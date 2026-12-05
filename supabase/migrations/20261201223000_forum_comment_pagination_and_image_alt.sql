alter table public.postingan_forum
  add column deskripsi_gambar text[] not null default '{}',
  add constraint postingan_forum_deskripsi_gambar_jumlah
    check (
      cardinality(deskripsi_gambar) = 0
      or cardinality(deskripsi_gambar) = cardinality(gambar)
    ),
  add constraint postingan_forum_deskripsi_gambar_panjang
    check (cardinality(deskripsi_gambar) <= 3);

drop function public.daftar_postingan_forum(
  uuid[], text, text, text, integer, integer
);

create function public.daftar_postingan_forum(
  p_post_ids uuid[] default null,
  p_q text default null,
  p_topik text default null,
  p_urut text default 'latest',
  p_limit integer default 6,
  p_offset integer default 0,
  p_hanya_gambar boolean default false
)
returns table (
  id uuid,
  judul text,
  isi text,
  gambar text[],
  deskripsi_gambar text[],
  topik public.tag_topik,
  dibuat_pada timestamptz,
  penulis_id uuid,
  penulis_nama text,
  penulis_foto text,
  jumlah_suka bigint,
  jumlah_komentar bigint,
  jumlah_pembaca bigint,
  disukai_oleh_saya boolean,
  total_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with kandidat as (
    select p.*
    from public.postingan_forum as p
    where
      (p_post_ids is null or p.id = any(p_post_ids))
      and (
        nullif(left(btrim(coalesce(p_q, '')), 100), '') is null
        or strpos(lower(p.judul), lower(left(btrim(p_q), 100))) > 0
        or strpos(lower(p.isi), lower(left(btrim(p_q), 100))) > 0
      )
      and (
        nullif(btrim(coalesce(p_topik, '')), '') is null
        or p.topik::text = p_topik
      )
      and (not coalesce(p_hanya_gambar, false) or cardinality(p.gambar) > 0)
  ),
  statistik as (
    select
      p.id,
      p.judul,
      p.isi,
      p.gambar,
      p.deskripsi_gambar,
      p.topik,
      p.dibuat_pada,
      p.penulis_id,
      coalesce(u.username, 'Pengguna') as penulis_nama,
      u.pfp_url as penulis_foto,
      (
        select count(*)
        from public.suka_postingan as s
        where s.postingan_id = p.id
      ) as jumlah_suka,
      (
        select count(*)
        from public.komentar_forum as k
        where k.postingan_id = p.id
      ) as jumlah_komentar,
      (
        select count(*)
        from public.baca_postingan as b
        where b.postingan_id = p.id
      ) as jumlah_pembaca,
      auth.uid() is not null and exists (
        select 1
        from public.suka_postingan as s
        where s.postingan_id = p.id
          and s.pengguna_id = auth.uid()
      ) as disukai_oleh_saya
    from kandidat as p
    left join public.pengguna as u on u.id = p.penulis_id
  ),
  dihitung as (
    select statistik.*, count(*) over () as total_count
    from statistik
  )
  select
    dihitung.id,
    dihitung.judul,
    dihitung.isi,
    dihitung.gambar,
    dihitung.deskripsi_gambar,
    dihitung.topik,
    dihitung.dibuat_pada,
    dihitung.penulis_id,
    dihitung.penulis_nama,
    dihitung.penulis_foto,
    dihitung.jumlah_suka,
    dihitung.jumlah_komentar,
    dihitung.jumlah_pembaca,
    dihitung.disukai_oleh_saya,
    dihitung.total_count
  from dihitung
  order by
    case when p_urut = 'popular' then dihitung.jumlah_suka end desc nulls last,
    case when p_urut = 'comments' then dihitung.jumlah_komentar end desc nulls last,
    case when p_urut = 'readers' then dihitung.jumlah_pembaca end desc nulls last,
    dihitung.dibuat_pada desc,
    dihitung.id
  limit least(greatest(coalesce(p_limit, 6), 1), 50)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

revoke all on function public.daftar_postingan_forum(
  uuid[], text, text, text, integer, integer, boolean
) from public, anon, authenticated;
grant execute on function public.daftar_postingan_forum(
  uuid[], text, text, text, integer, integer, boolean
) to anon, authenticated;

notify pgrst, 'reload schema';
