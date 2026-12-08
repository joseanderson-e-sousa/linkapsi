-- Read only. Run after staging 004; all booleans should be true.
select
  to_regprocedure('public.save_alpha_draft(jsonb,integer)') is not null as editor_rpc_present,
  to_regprocedure('public.publish_alpha_page(uuid,integer)') is not null as revision_publish_present,
  not has_table_privilege('anon','public.profiles','select') as anonymous_drafts_denied,
  has_table_privilege('anon','public.published_pages','select') as snapshots_readable,
  not has_function_privilege('anon','public.save_alpha_draft(jsonb,integer)','execute') as anonymous_editor_denied,
  not has_function_privilege('authenticated','linkapsi_private.publish_page_base(uuid)','execute') as bypass_publish_denied,
  (select count(*)=3 from pg_policy where polrelid='storage.objects'::regclass
    and polname in('alpha_assets_no_insert','alpha_assets_no_update','alpha_assets_no_delete')
    and not polpermissive) as direct_asset_mutations_blocked;
