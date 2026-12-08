-- EXPANSION ONLY. Legacy public policies remain until the coordinated cutover.
begin;
alter table public.profiles
  add column template text not null default 'elegance' check (template in ('elegance','minimal','essence')),
  add column theme jsonb not null default '{"primary":"#6B4A35","background":"#FCFAF7","font":"sans","cards":"rounded"}',
  add column photo_path text,
  add column logo_path text;
alter table public.links add column icon text not null default 'none'
  check (icon in ('none','link','phone','instagram'));

create table public.published_pages (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object' and snapshot->>'version' = '1'),
  published_at timestamptz not null default now()
);
alter table public.published_pages enable row level security;
revoke all on public.published_pages from public, anon, authenticated;
-- Backfill is not yet authoritative: keep it inaccessible until cutover so a
-- legacy unpublish cannot leave a publicly readable stale snapshot behind.

-- A private schema prevents RPC exposure of helpers. No arbitrary JSON accepted.
create schema if not exists linkapsi_private;
revoke all on schema linkapsi_private from public, anon, authenticated;
create function linkapsi_private.snapshot(target uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'version', 1, 'template', p.template, 'theme', p.theme,
    'photo_path', case when split_part(p.photo_path,'/',1) = p.user_id::text then p.photo_path end,
    'logo_path', case when split_part(p.logo_path,'/',1) = p.user_id::text then p.logo_path end,
    'assets', to_jsonb(array_remove(array[
      case when split_part(p.photo_path,'/',1) = p.user_id::text then p.photo_path end,
      case when split_part(p.logo_path,'/',1) = p.user_id::text then p.logo_path end], null)),
    'content', jsonb_build_object(
      'professional_name', p.professional_name, 'crp', p.crp, 'bio', p.bio,
      'photo_url', p.photo_url, 'areas_of_practice', p.areas_of_practice,
      'audience', p.audience, 'service_modes', p.service_modes, 'city', p.city,
      'instagram_url', p.instagram_url, 'whatsapp', p.whatsapp,
      'primary_cta_label', case when nullif(btrim(p.primary_cta_url),'') is not null
        then coalesce(nullif(btrim(p.primary_cta_label),''), 'Entrar em contato') else p.primary_cta_label end,
      'primary_cta_url', p.primary_cta_url),
    'blocks', coalesce((select jsonb_agg(jsonb_build_object(
      'id', l.id, 'title', l.title, 'url', l.url, 'type', l.type,
      'position', l.position, 'icon', l.icon) order by l.position, l.id)
      from public.links l where l.profile_id = p.id and l.is_active), '[]'::jsonb))
  from public.profiles p where p.id = target;
$$;
revoke all on function linkapsi_private.snapshot(uuid) from public, anon, authenticated;

-- Strict conservative subset of web URLs, also checked by the TypeScript URL parser.
create function linkapsi_private.web_url(value text) returns boolean
language sql immutable set search_path = '' as $$
 select coalesce(length(value) <= 2048 and
   value ~ '^https?://[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?(:[0-9]{1,5})?([/?#][^[:space:][:cntrl:]]*)?$'
   and value !~ '[\\]', false);
$$;
revoke all on function linkapsi_private.web_url(text) from public, anon, authenticated;

-- Freeze parent while modifying children: publish holds the same row lock.
-- Moving a block between profiles is deliberately not supported.
create function linkapsi_private.lock_block_parent() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.profile_id <> old.profile_id then
    raise exception 'Cannot transfer blocks';
  end if;
  perform 1 from public.profiles where id = case when tg_op = 'DELETE' then old.profile_id else new.profile_id end for update;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function linkapsi_private.lock_block_parent() from public, anon, authenticated;
create trigger links_lock_parent before insert or update or delete on public.links
for each row execute function linkapsi_private.lock_block_parent();

-- Preserve every currently public page without modifying IDs, slugs or draft data.
insert into public.published_pages(profile_id, slug, snapshot)
select id, slug, linkapsi_private.snapshot(id) from public.profiles where is_published;
commit;
