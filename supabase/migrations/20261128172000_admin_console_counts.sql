create or replace view public.konsol_dengan_jumlah
with (security_invoker = true)
as
select
  c.id,
  c.nama,
  c.merek,
  c.tipe,
  c.deskripsi,
  c.tahun_rilis,
  c.url_gambar_kartu,
  c.dibuat_pada,
  (select count(*) from public.model_konsol m where m.konsol_id = c.id) as jumlah_model,
  (select count(*) from public.tutorial t where t.konsol_id = c.id) as jumlah_tutorial
from public.konsol c;

grant select on public.konsol_dengan_jumlah to authenticated;
