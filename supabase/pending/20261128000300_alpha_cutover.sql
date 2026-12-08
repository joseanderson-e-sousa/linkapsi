-- DO NOT APPLY WITH THE CURRENT APPLICATION. See docs/database.md deployment gates.
-- Move into migrations only when the compatible reader/writer has been homologated.
begin;
lock table public.profiles, public.links, public.published_pages in share row exclusive mode;

-- Reconcile legacy edits/unpublishes since expansion under the same transaction lock.
delete from public.published_pages pp where not exists (
  select 1 from public.profiles p where p.id = pp.profile_id and p.is_published
);
insert into public.published_pages(profile_id, slug, snapshot)
select id, slug, linkapsi_private.snapshot(id) from public.profiles where is_published
on conflict (profile_id) do update set slug = excluded.slug, snapshot = excluded.snapshot, published_at = now();

drop policy profiles_public_read on public.profiles;
drop policy links_public_read on public.links;
revoke select on public.profiles, public.links from anon;
grant select on public.published_pages to anon, authenticated;
create policy published_pages_read on public.published_pages for select to anon, authenticated using (true);
create policy page_assets_published_read on storage.objects for select to anon, authenticated
using (bucket_id = 'page-assets' and exists (
  select 1 from public.published_pages pp where pp.snapshot->'assets' ? name
));

-- Reserve both the edited slug and the last published slug for the same owner.
-- Transaction advisory lock serializes cross-table slug checks.
create function linkapsi_private.guard_profile_identity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(42028001);
  if tg_op = 'UPDATE' and (new.id <> old.id or new.user_id <> old.user_id) then
    raise exception 'Cannot transfer profile';
  end if;
  if exists(select 1 from public.published_pages where slug = new.slug and profile_id <> new.id) then
    raise exception 'Slug already published' using errcode = '23505';
  end if;
  return new;
end;
$$;
revoke all on function linkapsi_private.guard_profile_identity() from public, anon, authenticated;
create trigger profiles_guard_identity before insert or update on public.profiles
for each row execute function linkapsi_private.guard_profile_identity();

create function public.publish_page(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  asset text;
  field text;
  max_length integer;
begin
  -- Lock order is parent row then global slug lock, matching profile updates.
  select * into p from public.profiles where id = target and user_id = auth.uid() for update;
  if not found then raise exception 'Profile unavailable' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(42028001);
  if exists(select 1 from public.profiles where slug = p.slug and id <> p.id) or
     exists(select 1 from public.published_pages where slug = p.slug and profile_id <> p.id) then
    raise exception 'Slug already reserved' using errcode = '23505';
  end if;
  if nullif(btrim(p.professional_name),'') is null or nullif(btrim(p.crp),'') is null or
     nullif(btrim(p.bio),'') is null or coalesce(cardinality(p.service_modes),0) = 0 or
     (nullif(p.whatsapp,'') is null and nullif(p.primary_cta_url,'') is null) then
    raise exception 'Required publication fields missing' using errcode = '22023';
  end if;
  for field, max_length in select * from (values
    ('professional_name',120),('crp',30),('slug',80),('bio',3000),('city',120),
    ('primary_cta_label',80),('primary_cta_url',2048),('instagram_url',2048),('photo_url',2048)
  ) as limits(field, max_length) loop
    if length(to_jsonb(p)->>field) > max_length then raise exception 'Text limit exceeded' using errcode = '22023'; end if;
  end loop;
  if (nullif(p.primary_cta_url,'') is not null and
        (not linkapsi_private.web_url(p.primary_cta_url) or nullif(btrim(p.primary_cta_label),'') is null)) or
     (nullif(p.instagram_url,'') is not null and not linkapsi_private.web_url(p.instagram_url)) or
     (nullif(p.photo_url,'') is not null and not linkapsi_private.web_url(p.photo_url)) or
     (nullif(p.whatsapp,'') is not null and p.whatsapp !~ '^[0-9]{10,15}$') then
    raise exception 'Invalid contact or image URL' using errcode = '22023';
  end if;
  if coalesce(cardinality(p.areas_of_practice),0) > 20 or coalesce(cardinality(p.audience),0) > 20 or cardinality(p.service_modes) > 20 or
     exists(select 1 from unnest(p.areas_of_practice || p.audience || p.service_modes) item
            where item is null or length(btrim(item)) = 0 or length(item) > 80) then
    raise exception 'Invalid list' using errcode = '22023';
  end if;
  if jsonb_typeof(p.theme) <> 'object' or not (p.theme ?& array['primary','background','font','cards']) or
     (select count(*) from jsonb_object_keys(p.theme)) <> 4 or
     p.theme->>'primary' !~ '^#[0-9A-Fa-f]{6}$' or p.theme->>'background' !~ '^#[0-9A-Fa-f]{6}$' or
     p.theme->>'font' not in ('sans','serif') or p.theme->>'cards' not in ('rounded','square') or
     exists(select 1 from jsonb_each(p.theme) where jsonb_typeof(value) <> 'string') then
    raise exception 'Invalid theme' using errcode = '22023';
  end if;
  if (select count(*) from public.links where profile_id = p.id) > 50 or exists(
    select 1 from public.links where profile_id = p.id and
      (length(btrim(title)) = 0 or length(title) > 120 or not linkapsi_private.web_url(url) or
       position not between 0 and 1000 or (type is not null and type not in ('link','card')))) then
    raise exception 'Invalid blocks' using errcode = '22023';
  end if;
  foreach asset in array array_remove(array[p.photo_path,p.logo_path],null) loop
    if split_part(asset,'/',1) <> p.user_id::text or
       not exists(select 1 from storage.objects where bucket_id = 'page-assets' and name = asset) then
      raise exception 'Asset unavailable' using errcode = '42501';
    end if;
  end loop;
  insert into public.published_pages(profile_id, slug, snapshot)
  values (p.id, p.slug, linkapsi_private.snapshot(p.id))
  on conflict (profile_id) do update set slug = excluded.slug, snapshot = excluded.snapshot, published_at = now();
end;
$$;
create function public.unpublish_page(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profiles where id = target and user_id = auth.uid() for update;
  if not found then raise exception 'Profile unavailable' using errcode = '42501'; end if;
  delete from public.published_pages where profile_id = target;
end;
$$;
revoke all on function public.publish_page(uuid), public.unpublish_page(uuid) from public, anon, authenticated;
grant execute on function public.publish_page(uuid), public.unpublish_page(uuid) to authenticated;
-- is_published is retained for compatibility/history only; no longer an authority.
commit;
