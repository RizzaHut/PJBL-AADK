create or replace view public.antrean_laporan
with (security_invoker = true)
as
with laporan_nama as (
  select
    l.id,
    l.target_type,
    l.target_id,
    l.status,
    l.judul_konten,
    l.cuplikan_konten,
    l.konten_dibuat_pada,
    l.pelapor_id,
    coalesce(p.username, l.pelapor_username) as pelapor_username,
    l.terlapor_id,
    coalesce(u.username, l.terlapor_username) as terlapor_username,
    l.alasan,
    l.dibuat_pada,
    l.ditinjau_oleh,
    coalesce(l.ditinjau_oleh_username, s.username) as ditinjau_oleh_username,
    l.ditinjau_pada
  from public.laporan l
  left join public.pengguna p on p.id = l.pelapor_id
  left join public.pengguna u on u.id = l.terlapor_id
  left join public.staf s on s.id = l.ditinjau_oleh
),
laporan_grup as (
  select
    target_type,
    target_id,
    (array_agg(status order by dibuat_pada, id))[1] as status,
    coalesce((array_agg(judul_konten order by dibuat_pada, id))[1], 'Konten dihapus') as judul_konten,
    coalesce((array_agg(cuplikan_konten order by dibuat_pada, id))[1], '') as cuplikan_konten,
    coalesce(
      (array_agg(konten_dibuat_pada order by dibuat_pada, id))[1],
      (array_agg(dibuat_pada order by dibuat_pada, id))[1]
    ) as konten_dibuat_pada,
    (array_agg(terlapor_id order by dibuat_pada, id))[1] as terlapor_id,
    (array_agg(terlapor_username order by dibuat_pada, id))[1] as terlapor_username,
    count(*) as jumlah_pelapor,
    jsonb_agg(
      jsonb_build_object(
        'username', pelapor_username,
        'alasan', alasan,
        'dibuat_pada', dibuat_pada
      )
      order by dibuat_pada desc, id desc
    ) as pelapor,
    (array_agg(coalesce(pelapor_username, 'akun dihapus') order by dibuat_pada, id))[1] as pelapor_pertama,
    min(dibuat_pada) as pertama_dilaporkan_pada,
    max(dibuat_pada) as terakhir_dilaporkan_pada,
    (array_agg(ditinjau_oleh_username order by dibuat_pada, id))[1] as ditinjau_oleh_username,
    (array_agg(ditinjau_pada order by dibuat_pada, id))[1] as ditinjau_pada
  from laporan_nama
  group by target_type, target_id
)
select
  target_type::text || ':' || target_id::text as kunci,
  target_type,
  target_id,
  status,
  judul_konten,
  cuplikan_konten,
  konten_dibuat_pada,
  terlapor_id,
  terlapor_username,
  jumlah_pelapor,
  pelapor,
  pelapor_pertama || case when jumlah_pelapor > 1 then ' +' || (jumlah_pelapor - 1)::text else '' end as pelapor_teks,
  case target_type
    when 'postingan_forum' then 'Post forum'
    when 'komentar_forum' then 'Komentar forum'
    else 'Komentar tutorial'
  end as jenis_label,
  pertama_dilaporkan_pada,
  terakhir_dilaporkan_pada,
  ditinjau_oleh_username,
  ditinjau_pada
from laporan_grup;

grant select on public.antrean_laporan to authenticated;

create or replace view public.peringatan_dashboard
with (security_invoker = true)
as
select
  p.id,
  p.pengguna_id,
  p.staf_id,
  p.staf_username,
  p.laporan_id,
  p.alasan,
  p.dibuat_pada,
  coalesce(u.username, p.penerima_username, 'akun dihapus') as penerima_username,
  coalesce(u.email, p.penerima_email, '') as penerima_email,
  a.kunci as laporan_kunci,
  case
    when a.kunci is null then ''
    else a.jenis_label || ' · ' ||
      case
        when length(a.cuplikan_konten) > 36 then rtrim(left(a.cuplikan_konten, 35)) || '…'
        else a.cuplikan_konten
      end
  end as laporan_label,
  a.target_type as jenis_konten,
  a.cuplikan_konten
from public.peringatan p
left join public.pengguna u on u.id = p.pengguna_id
left join public.laporan l on l.id = p.laporan_id
left join public.antrean_laporan a
  on a.target_type = l.target_type and a.target_id = l.target_id;

grant select on public.peringatan_dashboard to authenticated;
