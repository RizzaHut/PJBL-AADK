create or replace function public.teks_array_nonblank(p_values text[])
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_value text;
begin
  if p_values is null or cardinality(p_values) = 0 then
    return false;
  end if;
  foreach v_value in array p_values loop
    if nullif(btrim(v_value), '') is null then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

revoke all on function public.teks_array_nonblank(text[]) from public, anon;
grant execute on function public.teks_array_nonblank(text[]) to authenticated, service_role;

alter table public.tutorial
  add constraint tutorial_judul_panjang
    check (char_length(btrim(judul)) between 5 and 120),
  add constraint tutorial_item_valid
    check (public.teks_array_nonblank(item)),
  add constraint tutorial_peringatan_panjang
    check (char_length(coalesce(konten_peringatan, '')) <= 1000);

alter table public.langkah_tutorial
  add constraint langkah_tutorial_deskripsi_valid
    check (nullif(btrim(deskripsi), '') is not null);

alter table public.postingan_forum
  add constraint postingan_forum_judul_panjang
    check (char_length(btrim(judul)) between 5 and 120),
  add constraint postingan_forum_isi_panjang
    check (char_length(btrim(isi)) between 10 and 5000);

alter table public.komentar_forum
  add constraint komentar_forum_isi_panjang
    check (char_length(btrim(isi)) between 1 and 1000);

alter table public.komentar_tutorial
  add constraint komentar_tutorial_isi_panjang
    check (char_length(btrim(isi)) between 1 and 1000);

alter table public.laporan
  add constraint laporan_alasan_panjang
    check (char_length(btrim(alasan)) between 1 and 500);

drop policy if exists "tutorial_insert_teknisi" on public.tutorial;
create policy "tutorial_insert_teknisi" on public.tutorial
  for insert
  with check (
    public.peran_pengguna_ini() = 'teknisi'
    and auth.uid() = penulis_id
  );

drop policy if exists "tutorial_update" on public.tutorial;
create policy "tutorial_update" on public.tutorial
  for update
  using (auth.uid() = penulis_id or public.peran_staf_ini() = 'super_admin')
  with check (auth.uid() = penulis_id or public.peran_staf_ini() = 'super_admin');

drop policy if exists "komentar_forum_update_own" on public.komentar_forum;
create policy "komentar_forum_update_own" on public.komentar_forum
  for update
  using (auth.uid() = penulis_id)
  with check (auth.uid() = penulis_id);

drop policy if exists "komentar_tutorial_update_own" on public.komentar_tutorial;
create policy "komentar_tutorial_update_own" on public.komentar_tutorial
  for update
  using (auth.uid() = penulis_id)
  with check (auth.uid() = penulis_id);

create or replace function public.simpan_tutorial(
  p_id uuid,
  p_konsol_id uuid,
  p_judul text,
  p_tingkat public.tingkat_kesulitan,
  p_waktu public.estimasi_waktu,
  p_alat text[],
  p_peringatan text,
  p_langkah jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null or public.peran_pengguna_ini() is distinct from 'teknisi' then
    raise exception 'Khusus teknisi' using errcode = '42501';
  end if;

  if nullif(btrim(p_judul), '') is null
    or char_length(btrim(p_judul)) not between 5 and 120
    or p_konsol_id is null
    or p_tingkat is null
    or p_waktu is null
    or not public.teks_array_nonblank(p_alat)
    or char_length(btrim(coalesce(p_peringatan, ''))) > 1000 then
    raise exception 'Data tutorial tidak lengkap atau tidak valid' using errcode = '22023';
  end if;

  if jsonb_typeof(p_langkah) is distinct from 'array' then
    raise exception 'Data tutorial tidak lengkap atau tidak valid' using errcode = '22023';
  end if;
  if jsonb_array_length(p_langkah) = 0 then
    raise exception 'Data tutorial tidak lengkap atau tidak valid' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_langkah) as langkah(value)
    where jsonb_typeof(langkah.value) is distinct from 'object'
      or nullif(btrim(langkah.value->>'deskripsi'), '') is null
      or (
        nullif(langkah.value->>'url_gambar', '') is not null
        and langkah.value->>'url_gambar' not like auth.uid()::text || '/%'
      )
  ) then
    raise exception 'Langkah tutorial atau path gambar tidak valid' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.tutorial (
      konsol_id, penulis_id, judul, tingkat_kesulitan, estimasi_waktu, item, konten_peringatan
    )
    values (
      p_konsol_id, auth.uid(), btrim(p_judul), p_tingkat, p_waktu,
      array(select btrim(nilai) from unnest(p_alat) as nilai),
      nullif(btrim(p_peringatan), '')
    )
    returning id into v_id;
  else
    update public.tutorial
    set konsol_id = p_konsol_id,
        judul = btrim(p_judul),
        tingkat_kesulitan = p_tingkat,
        estimasi_waktu = p_waktu,
        item = array(select btrim(nilai) from unnest(p_alat) as nilai),
        konten_peringatan = nullif(btrim(p_peringatan), '')
    where id = p_id and penulis_id = auth.uid()
    returning id into v_id;

    if v_id is null then
      raise exception 'Tutorial tidak ditemukan' using errcode = 'P0002';
    end if;

    delete from public.langkah_tutorial where tutorial_id = v_id;
  end if;

  insert into public.langkah_tutorial (tutorial_id, nomor_langkah, deskripsi, url_gambar)
  select
    v_id,
    langkah.ordinality::integer,
    btrim(langkah.value->>'deskripsi'),
    nullif(langkah.value->>'url_gambar', '')
  from jsonb_array_elements(p_langkah) with ordinality as langkah(value, ordinality);

  return v_id;
end;
$$;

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

drop trigger if exists trg_tutup_laporan_postingan_dihapus on public.postingan_forum;
create trigger trg_tutup_laporan_postingan_dihapus
  after delete on public.postingan_forum
  for each row execute function public.tutup_laporan_saat_konten_dihapus();

drop trigger if exists trg_tutup_laporan_komentar_forum_dihapus on public.komentar_forum;
create trigger trg_tutup_laporan_komentar_forum_dihapus
  after delete on public.komentar_forum
  for each row execute function public.tutup_laporan_saat_konten_dihapus();

drop trigger if exists trg_tutup_laporan_komentar_tutorial_dihapus on public.komentar_tutorial;
create trigger trg_tutup_laporan_komentar_tutorial_dihapus
  after delete on public.komentar_tutorial
  for each row execute function public.tutup_laporan_saat_konten_dihapus();

revoke all on function public.simpan_tutorial(
  uuid, uuid, text, public.tingkat_kesulitan, public.estimasi_waktu, text[], text, jsonb
) from public, anon;
grant execute on function public.simpan_tutorial(
  uuid, uuid, text, public.tingkat_kesulitan, public.estimasi_waktu, text[], text, jsonb
) to authenticated;

revoke all on function public.buat_laporan(
  public.target_laporan, uuid, text
) from public, anon;
grant execute on function public.buat_laporan(
  public.target_laporan, uuid, text
) to authenticated;

revoke all on function public.tangani_laporan(
  public.target_laporan, uuid, boolean, text
) from public, anon;
grant execute on function public.tangani_laporan(
  public.target_laporan, uuid, boolean, text
) to authenticated;

revoke all on function public.tutup_laporan_saat_konten_dihapus()
  from public, anon, authenticated;