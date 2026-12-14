-- Native secret-key upload cutover. Apply only after staging verification.
-- The browser remains authenticated with the publishable key and cannot write
-- directly to Storage. The server validates and normalizes bytes before using
-- service_role for the insert and attestation.
begin;

revoke execute on function public.attest_page_asset(text, uuid, text, text)
  from linkapsi_asset_writer;
grant execute on function public.attest_page_asset(text, uuid, text, text)
  to service_role;

-- Keep the legacy role present for rollback/audit, but unusable for attestation.
revoke insert on storage.objects from linkapsi_asset_writer;

commit;
