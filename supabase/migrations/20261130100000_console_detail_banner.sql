alter table public.konsol
  add column url_gambar_banner text;

drop policy if exists listing_photos_delete_super_admin on storage.objects;
create policy listing_photos_delete_super_admin
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'listing-photos'
    and public.peran_staf_ini() = 'super_admin'
  );
