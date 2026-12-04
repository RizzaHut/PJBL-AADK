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
    when 'tutorial' then 'Tutorial'
    else 'Komentar tutorial'
  end as jenis_label,
  pertama_dilaporkan_pada,
  terakhir_dilaporkan_pada,
  ditinjau_oleh_username,
  ditinjau_pada
from laporan_grup;

grant select on public.antrean_laporan to authenticated;

create or replace function public.buat_laporan(
  p_target public.target_laporan,
  p_target_id uuid,
  p_alasan text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_penulis uuid;
  v_judul text;
  v_isi text;
  v_dibuat timestamptz;
  v_id uuid;
begin
  if auth.uid() is null or public.peran_pengguna_ini() is null then
    raise exception 'Harus masuk sebagai pengguna' using errcode = '42501';
  end if;
  if p_target is null or p_target_id is null
    or char_length(btrim(coalesce(p_alasan, ''))) not between 1 and 500 then
    raise exception 'Data laporan tidak valid' using errcode = '22023';
  end if;

  if p_target = 'postingan_forum' then
    select penulis_id, judul, isi, dibuat_pada
    into v_penulis, v_judul, v_isi, v_dibuat
    from public.postingan_forum
    where id = p_target_id;
  elsif p_target = 'komentar_forum' then
    select k.penulis_id, 'Re: ' || p.judul, k.isi, k.dibuat_pada
    into v_penulis, v_judul, v_isi, v_dibuat
    from public.komentar_forum k
    join public.postingan_forum p on p.id = k.postingan_id
    where k.id = p_target_id;
  elsif p_target = 'komentar_tutorial' then
    select k.penulis_id, t.judul, k.isi, k.dibuat_pada
    into v_penulis, v_judul, v_isi, v_dibuat
    from public.komentar_tutorial k
    join public.tutorial t on t.id = k.tutorial_id
    where k.id = p_target_id;
  elsif p_target = 'tutorial' then
    select
      t.penulis_id,
      t.judul,
      coalesce(
        (select lt.deskripsi from public.langkah_tutorial lt
         where lt.tutorial_id = t.id order by lt.nomor_langkah limit 1),
        t.konten_peringatan,
        t.judul
      ),
      t.dibuat_pada
    into v_penulis, v_judul, v_isi, v_dibuat
    from public.tutorial t
    where t.id = p_target_id;
  else
    raise exception 'Jenis target laporan tidak valid' using errcode = '22023';
  end if;

  if v_penulis is null then
    raise exception 'Konten tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_penulis = auth.uid() then
    raise exception 'Tidak bisa melaporkan konten sendiri' using errcode = '22023';
  end if;

  insert into public.laporan (
    pelapor_id, target_type, target_id, alasan, terlapor_id,
    judul_konten, cuplikan_konten, konten_dibuat_pada
  )
  values (
    auth.uid(), p_target, p_target_id, btrim(p_alasan), v_penulis,
    v_judul, left(v_isi, 1000), v_dibuat
  )
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.tangani_laporan(
  p_target public.target_laporan,
  p_target_id uuid,
  p_hapus boolean,
  p_alasan_peringatan text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pertama uuid;
  v_terlapor uuid;
  v_staf_username text;
  v_status public.status_laporan;
  v_deleted integer;
begin
  if not public.adalah_staf() then
    raise exception 'Khusus staf' using errcode = '42501';
  end if;
  if p_target is null or p_target_id is null or p_hapus is null
    or char_length(coalesce(p_alasan_peringatan, '')) > 500 then
    raise exception 'Data keputusan laporan tidak valid' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_target::text), hashtext(p_target_id::text));

  select id, terlapor_id
  into v_pertama, v_terlapor
  from public.laporan
  where target_type = p_target
    and target_id = p_target_id
    and status = 'pending'
  order by dibuat_pada, id
  limit 1
  for update;

  if v_pertama is null then
    raise exception 'Tidak ada laporan menunggu untuk konten ini' using errcode = 'P0002';
  end if;

  select username into v_staf_username
  from public.staf
  where id = auth.uid();

  v_status := case
    when p_hapus then 'reviewed'::public.status_laporan
    else 'dismissed'::public.status_laporan
  end;

  update public.laporan
  set status = v_status,
      ditinjau_oleh = auth.uid(),
      ditinjau_oleh_username = v_staf_username,
      ditinjau_pada = now()
  where target_type = p_target
    and target_id = p_target_id
    and status = 'pending';

  if p_hapus then
    if v_terlapor is not null and nullif(btrim(p_alasan_peringatan), '') is not null then
      insert into public.peringatan (
        pengguna_id, staf_id, staf_username, laporan_id, alasan
      )
      values (
        v_terlapor, auth.uid(), v_staf_username, v_pertama, btrim(p_alasan_peringatan)
      );
    end if;

    if p_target = 'postingan_forum' then
      delete from public.postingan_forum where id = p_target_id;
    elsif p_target = 'komentar_forum' then
      delete from public.komentar_forum where id = p_target_id;
    elsif p_target = 'komentar_tutorial' then
      delete from public.komentar_tutorial where id = p_target_id;
    elsif p_target = 'tutorial' then
      delete from public.tutorial where id = p_target_id;
    end if;

    get diagnostics v_deleted = row_count;
    if v_deleted <> 1 then
      raise exception 'Konten tidak ditemukan' using errcode = 'P0002';
    end if;
  end if;
end;
$$;

create or replace function public.tutup_laporan_saat_konten_dihapus()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target public.target_laporan;
begin
  v_target := case tg_table_name
    when 'postingan_forum' then 'postingan_forum'::public.target_laporan
    when 'komentar_forum' then 'komentar_forum'::public.target_laporan
    when 'komentar_tutorial' then 'komentar_tutorial'::public.target_laporan
    when 'tutorial' then 'tutorial'::public.target_laporan
    else null
  end;

  if v_target is not null then
    update public.laporan
    set status = 'dismissed',
        ditinjau_oleh = null,
        ditinjau_oleh_username = 'Sistem',
        ditinjau_pada = now()
    where target_type = v_target
      and target_id = old.id
      and status = 'pending';
  end if;

  return old;
end;
$$;

drop trigger if exists trg_tutup_laporan_tutorial_dihapus on public.tutorial;
create trigger trg_tutup_laporan_tutorial_dihapus
  after delete on public.tutorial
  for each row execute function public.tutup_laporan_saat_konten_dihapus();
