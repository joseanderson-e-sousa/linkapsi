-- Execute the ENTIRE file in Supabase SQL Editor. Returns one JSON document.
-- No application rows, emails, tokens or object names are returned.
begin transaction isolation level repeatable read read only;
set local statement_timeout = '60s';
with relations as (
  select c.oid, n.nspname as schema_name, c.relname as table_name,
    c.relrowsecurity as rls, c.relforcerowsecurity as force_rls
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public','storage') and c.relkind in ('r','p')
), report as (
  select 'tables' as section, coalesce(jsonb_agg(to_jsonb(r) - 'oid'),'[]') as items from relations r
  union all select 'columns', coalesce(jsonb_agg(to_jsonb(c)),'[]')
    from information_schema.columns c where table_schema in ('public','storage')
  union all select 'constraints', coalesce(jsonb_agg(jsonb_build_object(
    'schema',r.schema_name,'table',r.table_name,'name',c.conname,'validated',c.convalidated,
    'definition',pg_get_constraintdef(c.oid))),'[]')
    from pg_constraint c join relations r on r.oid = c.conrelid
  union all select 'indexes', coalesce(jsonb_agg(to_jsonb(i)),'[]') from pg_indexes i where schemaname in ('public','storage')
  union all select 'policies', coalesce(jsonb_agg(to_jsonb(p)),'[]') from pg_policies p where schemaname in ('public','storage')
  union all select 'table_grants', coalesce(jsonb_agg(to_jsonb(g)),'[]') from information_schema.table_privileges g where table_schema in ('public','storage')
  union all select 'column_grants', coalesce(jsonb_agg(to_jsonb(g)),'[]') from information_schema.column_privileges g where table_schema in ('public','storage')
  union all select 'routine_grants', coalesce(jsonb_agg(to_jsonb(g)),'[]') from information_schema.routine_privileges g where routine_schema in ('public','linkapsi_private','storage')
  union all select 'default_privileges', coalesce(jsonb_agg(jsonb_build_object(
    'schema',n.nspname,'owner',pg_get_userbyid(d.defaclrole),'type',d.defaclobjtype,'acl',d.defaclacl)),'[]')
    from pg_default_acl d left join pg_namespace n on n.oid = d.defaclnamespace
    where n.nspname in ('public','storage','linkapsi_private') or d.defaclnamespace = 0
  union all select 'functions', coalesce(jsonb_agg(jsonb_build_object(
    'schema',n.nspname,'name',p.proname,'arguments',pg_get_function_identity_arguments(p.oid),
    'security_definer',p.prosecdef,'config',p.proconfig,'acl',p.proacl,'definition',pg_get_functiondef(p.oid))),'[]')
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public','linkapsi_private','storage') and p.prokind = 'f'
  union all select 'triggers', coalesce(jsonb_agg(jsonb_build_object(
    'schema',n.nspname,'table',c.relname,'name',t.tgname,'enabled',t.tgenabled,'definition',pg_get_triggerdef(t.oid))),'[]')
    from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
    where not t.tgisinternal and n.nspname in ('public','storage','auth')
  union all select 'row_counts', coalesce(jsonb_agg(jsonb_build_object(
    'schema',r.schema_name,'table',r.table_name,'count',
    ((xpath('/row/n/text()',query_to_xml(format('select count(*) as n from %I.%I',r.schema_name,r.table_name),false,true,'')))[1]::text)::bigint)),'[]')
    from relations r
  union all select 'buckets', coalesce(jsonb_agg(jsonb_build_object(
    'id',id,'public',public,'file_size_limit',file_size_limit,'allowed_mime_types',allowed_mime_types)),'[]') from storage.buckets
)
select jsonb_object_agg(section,items) as linkapsi_diagnostic from report;
rollback;
