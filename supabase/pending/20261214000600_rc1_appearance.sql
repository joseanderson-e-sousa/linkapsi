-- RC1 additive contract. Apply only after 001-005 and explicit staging approval.
-- No existing themes, snapshots, assets or migrations are rewritten.
begin;
create function linkapsi_private.valid_theme(t jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
begin
 if jsonb_typeof(t) is distinct from 'object' then return false; end if;
 return t ?& array['primary','background','font','cards']
 and not exists(select 1 from jsonb_each(t) where key not in ('primary','background','font','cards','button','buttonText','text','heading') or jsonb_typeof(value)<>'string')
 and t->>'font' in ('sans','serif') and t->>'cards' in ('rounded','square')
 and not exists(select 1 from jsonb_each_text(t) where key in ('primary','background','button','buttonText','text','heading') and value !~ '^#[0-9A-Fa-f]{6}$');
end; $$;
create function linkapsi_private.color_luminance(c text) returns double precision
language sql immutable strict set search_path='' as $$
 select sum((case when v<=0.04045 then v/12.92 else power((v+0.055)/1.055,2.4) end)*weight)
 from (select get_byte(decode(substr(c,2),'hex'),i)/255.0 as v,weight from (values(0,0.2126),(1,0.7152),(2,0.0722)) x(i,weight)) rgb;
$$;
create function linkapsi_private.color_contrast(a text,b text) returns double precision
language sql immutable strict set search_path='' as $$
 select (greatest(x,y)+0.05)/(least(x,y)+0.05) from (select linkapsi_private.color_luminance(a) x,linkapsi_private.color_luminance(b) y) l;
$$;
revoke all on function linkapsi_private.valid_theme(jsonb),linkapsi_private.color_luminance(text),linkapsi_private.color_contrast(text,text) from public,anon,authenticated;
-- Validate draft themes inside the existing SECURITY DEFINER save wrapper.
-- Direct table updates are also checked without exposing private helpers.
create function linkapsi_private.guard_theme() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if not linkapsi_private.valid_theme(new.theme) then raise exception 'Invalid theme' using errcode='22023'; end if;
 return new;
end; $$;
revoke all on function linkapsi_private.guard_theme() from public,anon,authenticated;
create trigger profiles_theme_contract before insert or update of theme on public.profiles
for each row execute function linkapsi_private.guard_theme();
alter table public.links drop constraint links_icon_check;
alter table public.links add constraint links_icon_check check(icon in ('none','link','phone','instagram','contact','calendar','location','website','email','video','content','care'));
create or replace function linkapsi_private.publish_page_base(target uuid) returns void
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
  if not linkapsi_private.valid_theme(p.theme) then
    raise exception 'Invalid theme' using errcode='22023';
  end if;
  if (p.theme ? 'text' and linkapsi_private.color_contrast(p.theme->>'text',p.theme->>'background')<4.5)
     or (p.theme ? 'heading' and linkapsi_private.color_contrast(p.theme->>'heading',p.theme->>'background')<4.5)
     or (p.theme ? 'buttonText' and linkapsi_private.color_contrast(p.theme->>'buttonText',coalesce(p.theme->>'button',p.theme->>'primary'))<4.5) then
    raise exception 'Insufficient theme contrast' using errcode='22023';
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
revoke all on function linkapsi_private.publish_page_base(uuid) from public,anon,authenticated;
commit;
