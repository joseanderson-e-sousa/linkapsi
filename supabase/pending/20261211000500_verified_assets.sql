-- Local preparation only. Requires 001-004, authorized staging and a scoped JWT.
begin;
create role linkapsi_asset_writer nologin noinherit;
grant linkapsi_asset_writer to authenticator;
grant usage on schema public, storage to linkapsi_asset_writer;
grant insert on storage.objects to linkapsi_asset_writer;
create policy verified_asset_writer_insert on storage.objects for insert to linkapsi_asset_writer
with check(bucket_id='page-assets' and name ~ '^[0-9a-f-]{36}/(photo|logo)/[0-9a-f-]{36}\.webp$');
create policy verified_asset_writer_scope on storage.objects as restrictive for insert to linkapsi_asset_writer
with check(bucket_id='page-assets' and name ~ '^[0-9a-f-]{36}/(photo|logo)/[0-9a-f-]{36}\.webp$');
create table linkapsi_private.verified_assets (
 path text primary key, owner_id uuid not null references auth.users(id),
 kind text not null check(kind in ('photo','logo')), sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 created_at timestamptz not null default now()
);
revoke all on linkapsi_private.verified_assets from public,anon,authenticated,linkapsi_asset_writer;
create function public.attest_page_asset(asset_path text, asset_owner uuid, asset_kind text, digest text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if asset_kind not in ('photo','logo') or asset_path !~ ('^'||asset_owner::text||'/'||asset_kind||'/[0-9a-f-]{36}\.webp$')
 or not exists(select 1 from storage.objects where bucket_id='page-assets' and name=asset_path)
 then raise exception 'Invalid asset' using errcode='22023'; end if;
 insert into linkapsi_private.verified_assets(path,owner_id,kind,sha256) values(asset_path,asset_owner,asset_kind,digest);
end; $$;
revoke all on function public.attest_page_asset(text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.attest_page_asset(text,uuid,text,text) to linkapsi_asset_writer;

create function linkapsi_private.check_asset(path text, owner_id uuid, kind text) returns boolean
language sql stable security definer set search_path='' as $$
 select path is null or exists(select 1 from linkapsi_private.verified_assets a
 where a.path=$1 and a.owner_id=$2 and a.kind=$3);
$$;
revoke all on function linkapsi_private.check_asset(text,uuid,text) from public,anon,authenticated;

-- Extend the existing atomic save; omission preserves old clients' image choices.
alter function public.save_alpha_draft(jsonb,integer) rename to save_alpha_draft_without_assets;
alter function public.save_alpha_draft_without_assets(jsonb,integer) set schema linkapsi_private;
revoke all on function linkapsi_private.save_alpha_draft_without_assets(jsonb,integer) from public,anon,authenticated;
create function public.save_alpha_draft(payload jsonb, expected_revision integer) returns integer
language plpgsql security definer set search_path='' as $$
declare revision integer;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if not linkapsi_private.check_asset(payload->>'photo_path',auth.uid(),'photo') or
    not linkapsi_private.check_asset(payload->>'logo_path',auth.uid(),'logo') then
   raise exception 'Unverified asset' using errcode='22023'; end if;
 revision:=linkapsi_private.save_alpha_draft_without_assets(payload,expected_revision);
 update public.profiles set
 photo_path=case when payload ? 'photo_path' then payload->>'photo_path' else photo_path end,
 logo_path=case when payload ? 'logo_path' then payload->>'logo_path' else logo_path end
 where user_id=auth.uid();
 return revision;
end; $$;
revoke all on function public.save_alpha_draft(jsonb,integer) from public,anon,authenticated;
grant execute on function public.save_alpha_draft(jsonb,integer) to authenticated;
create or replace function public.publish_page(target uuid) returns void
language plpgsql security definer set search_path='' as $$
declare p public.profiles;
begin
 select * into p from public.profiles where id=target and user_id=auth.uid() for update;
 if not found then raise exception 'Profile unavailable' using errcode='42501'; end if;
 if not linkapsi_private.check_asset(p.photo_path,auth.uid(),'photo') or
    not linkapsi_private.check_asset(p.logo_path,auth.uid(),'logo') then
   raise exception 'Unverified asset' using errcode='22023'; end if;
 perform linkapsi_private.publish_page_base(target);
end; $$;
commit;
