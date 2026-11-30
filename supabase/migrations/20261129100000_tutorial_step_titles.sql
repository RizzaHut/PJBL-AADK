alter table public.langkah_tutorial
  add column judul text not null default '',
  add constraint langkah_tutorial_judul_panjang
    check (char_length(btrim(judul)) <= 120),
  add constraint langkah_tutorial_deskripsi_panjang
    check (char_length(btrim(deskripsi)) <= 1000);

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
      or nullif(btrim(langkah.value->>'judul'), '') is null
      or char_length(btrim(langkah.value->>'judul')) > 120
      or nullif(btrim(langkah.value->>'deskripsi'), '') is null
      or char_length(btrim(langkah.value->>'deskripsi')) > 1000
      or (
        nullif(langkah.value->>'url_gambar', '') is not null
        and langkah.value->>'url_gambar' not like auth.uid()::text || '/%'
      )
  ) then
    raise exception 'Judul, isi langkah, atau path gambar tidak valid' using errcode = '22023';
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

  insert into public.langkah_tutorial (
    tutorial_id, nomor_langkah, judul, deskripsi, url_gambar
  )
  select
    v_id,
    langkah.ordinality::integer,
    btrim(langkah.value->>'judul'),
    btrim(langkah.value->>'deskripsi'),
    nullif(langkah.value->>'url_gambar', '')
  from jsonb_array_elements(p_langkah) with ordinality as langkah(value, ordinality);

  return v_id;
end;
$$;
