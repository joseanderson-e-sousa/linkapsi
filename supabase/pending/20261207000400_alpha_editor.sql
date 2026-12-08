-- STAGING ONLY after 001/002/003 and explicit authorization. Never automatic cutover.
begin;
alter table public.profiles add column positioning text not null default '' check(length(positioning)<=300),
  add column approach text not null default '' check(length(approach)<=300),
  add column editor_revision integer not null default 0;
alter table public.links add column description text not null default '' check(length(description)<=500);

-- Preserve old snapshots. New publications use an additive v1 allowlist.
alter function linkapsi_private.snapshot(uuid) rename to snapshot_base;
create function linkapsi_private.snapshot(target uuid) returns jsonb
language sql stable set search_path='' as $$
 select linkapsi_private.snapshot_base(target) || jsonb_build_object(
   'positioning',p.positioning,'approach',p.approach,
   'blocks',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'title',l.title,
     'description',l.description,'url',l.url,'type',l.type,'position',l.position,'icon',l.icon)
     order by l.position,l.id) from public.links l where l.profile_id=p.id and l.is_active),'[]'::jsonb))
 from public.profiles p where p.id=target;
$$;
revoke all on function linkapsi_private.snapshot(uuid) from public,anon,authenticated;

-- No binary attestation exists yet. Deny direct writes even in the presence of
-- additional permissive policies. Existing objects and snapshots are preserved.
create policy alpha_assets_no_insert on storage.objects as restrictive for insert to anon,authenticated
 with check(bucket_id <> 'page-assets');
create policy alpha_assets_no_update on storage.objects as restrictive for update to anon,authenticated
 using(bucket_id <> 'page-assets') with check(bucket_id <> 'page-assets');
create policy alpha_assets_no_delete on storage.objects as restrictive for delete to anon,authenticated
 using(bucket_id <> 'page-assets');
alter function public.publish_page(uuid) set schema linkapsi_private;
alter function linkapsi_private.publish_page(uuid) rename to publish_page_base;
revoke all on function linkapsi_private.publish_page_base(uuid) from public,anon,authenticated;
create function public.publish_page(target uuid) returns void
language plpgsql security definer set search_path='' as $$
declare p public.profiles;
begin
 select * into p from public.profiles where id=target and user_id=auth.uid() for update;
 if not found then raise exception 'Profile unavailable' using errcode='42501'; end if;
 if p.photo_path is not null or p.logo_path is not null then
   raise exception 'Image publication disabled pending binary attestation' using errcode='22023';
 end if;
 perform linkapsi_private.publish_page_base(target);
end;
$$;
revoke all on function public.publish_page(uuid) from public,anon,authenticated;
grant execute on function public.publish_page(uuid) to authenticated;

-- Atomic profile + block write. Ownership comes exclusively from auth.uid().
-- Revision prevents silent overwrite between two editor tabs.
create function public.save_alpha_draft(payload jsonb, expected_revision integer) returns integer
language plpgsql security definer set search_path='' as $$
declare p public.profiles; v public.profiles; b jsonb; i integer:=0; next_revision integer;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 select * into p from public.profiles where user_id=auth.uid() for update;
 if expected_revision is null or expected_revision<0 or coalesce(p.editor_revision,0) <> expected_revision then raise exception 'Draft changed; reload' using errcode='40001'; end if;
 if jsonb_typeof(payload->'values') is distinct from 'object' or jsonb_typeof(payload->'blocks') is distinct from 'array'
   or jsonb_array_length(payload->'blocks')>50 then raise exception 'Invalid draft' using errcode='22023'; end if;
 v := jsonb_populate_record(null::public.profiles,payload->'values');
 if v.slug is null or length(v.slug)>80 or v.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Invalid slug' using errcode='22023'; end if;
 insert into public.profiles(id,user_id,slug,professional_name,crp,bio,areas_of_practice,audience,service_modes,city,whatsapp,instagram_url,primary_cta_label,primary_cta_url,template,theme,positioning,approach,editor_revision)
 values(coalesce(p.id,gen_random_uuid()),auth.uid(),v.slug,v.professional_name,v.crp,v.bio,v.areas_of_practice,v.audience,v.service_modes,v.city,v.whatsapp,v.instagram_url,v.primary_cta_label,v.primary_cta_url,payload->>'template',payload->'theme',payload->>'positioning',payload->>'approach',1)
 on conflict(user_id) do update set slug=excluded.slug,professional_name=excluded.professional_name,crp=excluded.crp,bio=excluded.bio,areas_of_practice=excluded.areas_of_practice,audience=excluded.audience,service_modes=excluded.service_modes,city=excluded.city,whatsapp=excluded.whatsapp,instagram_url=excluded.instagram_url,primary_cta_label=excluded.primary_cta_label,primary_cta_url=excluded.primary_cta_url,template=excluded.template,theme=excluded.theme,positioning=excluded.positioning,approach=excluded.approach,editor_revision=profiles.editor_revision+1
 returning * into p;
 -- Reject foreign IDs before modifying any block. Exceptions roll back all writes.
 for b in select value from jsonb_array_elements(payload->'blocks') loop
   if exists(select 1 from public.links where id=(b->>'id')::uuid and profile_id<>p.id) then raise exception 'Foreign block' using errcode='42501'; end if;
   if nullif(btrim(b->>'title'),'') is null or length(b->>'title')>120 or not linkapsi_private.web_url(b->>'url') then raise exception 'Invalid block' using errcode='22023'; end if;
 end loop;
 if (select count(distinct value->>'id') from jsonb_array_elements(payload->'blocks')) <> jsonb_array_length(payload->'blocks') then raise exception 'Duplicate blocks'; end if;
 delete from public.links where profile_id=p.id and id not in(select (value->>'id')::uuid from jsonb_array_elements(payload->'blocks'));
 for b in select value from jsonb_array_elements(payload->'blocks') loop
   insert into public.links(id,profile_id,title,description,url,type,position,icon,is_active)
   values((b->>'id')::uuid,p.id,b->>'title',b->>'description',b->>'url','card',i,b->>'icon',(b->>'is_active')::boolean)
   on conflict(id) do update set title=excluded.title,description=excluded.description,url=excluded.url,position=excluded.position,icon=excluded.icon,is_active=excluded.is_active
   where links.profile_id=p.id;
   if not found then raise exception 'Foreign block' using errcode='42501'; end if;
   i:=i+1;
 end loop;
 next_revision:=p.editor_revision;
 return next_revision;
end;
$$;
revoke all on function public.save_alpha_draft(jsonb,integer) from public,anon,authenticated;
grant execute on function public.save_alpha_draft(jsonb,integer) to authenticated;

create function public.publish_alpha_page(target uuid, expected_revision integer) returns void
language plpgsql security definer set search_path='' as $$
declare current_revision integer;
begin
 select editor_revision into current_revision from public.profiles where id=target and user_id=auth.uid() for update;
 if not found then raise exception 'Profile unavailable' using errcode='42501'; end if;
 if expected_revision is null or current_revision<>expected_revision then raise exception 'Draft changed; reload' using errcode='40001'; end if;
 perform public.publish_page(target);
end;
$$;
revoke all on function public.publish_alpha_page(uuid,integer) from public,anon,authenticated;
grant execute on function public.publish_alpha_page(uuid,integer) to authenticated;
commit;
