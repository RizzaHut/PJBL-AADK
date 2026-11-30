alter table public.pengajuan_teknisi
  add column if not exists ditinjau_oleh_username text;

update public.pengajuan_teknisi p
set ditinjau_oleh_username = s.username
from public.staf s
where p.ditinjau_oleh = s.id
  and p.ditinjau_oleh_username is null;

alter table public.laporan
  add column if not exists ditinjau_oleh_username text;

update public.laporan l
set ditinjau_oleh_username = s.username
from public.staf s
where l.ditinjau_oleh = s.id
  and l.ditinjau_oleh_username is null;

alter table public.peringatan
  add column if not exists staf_username text;

update public.peringatan p
set staf_username = s.username
from public.staf s
where p.staf_id = s.id
  and p.staf_username is null;

alter table public.pengajuan_teknisi
  drop constraint if exists pengajuan_teknisi_ditinjau_oleh_fkey;
alter table public.pengajuan_teknisi
  add constraint pengajuan_teknisi_ditinjau_oleh_fkey
  foreign key (ditinjau_oleh) references public.staf(id) on delete set null;

alter table public.laporan
  drop constraint if exists laporan_ditinjau_oleh_fkey;
alter table public.laporan
  add constraint laporan_ditinjau_oleh_fkey
  foreign key (ditinjau_oleh) references public.staf(id) on delete set null;

alter table public.peringatan
  alter column staf_id drop not null;
alter table public.peringatan
  drop constraint if exists peringatan_staf_id_fkey;
alter table public.peringatan
  add constraint peringatan_staf_id_fkey
  foreign key (staf_id) references public.staf(id) on delete set null;

create or replace function public.ubah_peran_pengguna(
  p_id uuid,
  p_peran public.peran_pengguna
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.peran_staf_ini() is distinct from 'super_admin' then
    raise exception 'Khusus Super Admin' using errcode = '42501';
  end if;

  if exists (select 1 from public.staf where id = p_id) then
    raise exception 'Akun staf tidak dapat diubah sebagai pengguna' using errcode = '22023';
  end if;

  update public.pengguna
  set peran = p_peran
  where id = p_id;

  if not found then
    raise exception 'Pengguna tidak ditemukan' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.setujui_pengajuan(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_staf_username text;
begin
  if not public.adalah_staf() then
    raise exception 'Khusus staf' using errcode = '42501';
  end if;

  select username into v_staf_username
  from public.staf
  where id = auth.uid();

  update public.pengajuan_teknisi
  set status = 'approved',
      ditinjau_oleh = auth.uid(),
      ditinjau_oleh_username = v_staf_username,
      ditinjau_pada = now()
  where id = p_id and status = 'pending'
  returning pengguna_id into v_user;

  if v_user is null then
    raise exception 'Pengajuan tidak ditemukan atau sudah diputuskan' using errcode = 'P0002';
  end if;

  update public.pengguna
  set peran = 'teknisi'
  where id = v_user and peran = 'anggota';
end;
$$;

create or replace function public.tolak_pengajuan(p_id uuid, p_alasan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staf_username text;
begin
  if not public.adalah_staf() then
    raise exception 'Khusus staf' using errcode = '42501';
  end if;
  if nullif(btrim(p_alasan), '') is null then
    raise exception 'Alasan penolakan wajib diisi' using errcode = '22023';
  end if;

  select username into v_staf_username
  from public.staf
  where id = auth.uid();

  update public.pengajuan_teknisi
  set status = 'rejected',
      alasan_penolakan = btrim(p_alasan),
      ditinjau_oleh = auth.uid(),
      ditinjau_oleh_username = v_staf_username,
      ditinjau_pada = now(),
      cooldown_sampai = now() + interval '30 days'
  where id = p_id and status = 'pending';

  if not found then
    raise exception 'Pengajuan tidak ditemukan atau sudah diputuskan' using errcode = 'P0002';
  end if;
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
begin
  if not public.adalah_staf() then
    raise exception 'Khusus staf' using errcode = '42501';
  end if;

  select id, terlapor_id into v_pertama, v_terlapor
  from public.laporan
  where target_type = p_target and target_id = p_target_id and status = 'pending'
  order by dibuat_pada
  limit 1;
  if v_pertama is null then
    raise exception 'Tidak ada laporan menunggu untuk konten ini' using errcode = 'P0002';
  end if;

  select username into v_staf_username
  from public.staf
  where id = auth.uid();

  if p_hapus then
    if p_target = 'postingan_forum' then
      delete from public.postingan_forum where id = p_target_id;
    elsif p_target = 'komentar_forum' then
      delete from public.komentar_forum where id = p_target_id;
    else
      delete from public.komentar_tutorial where id = p_target_id;
    end if;

    if v_terlapor is not null and nullif(btrim(p_alasan_peringatan), '') is not null then
      insert into public.peringatan (pengguna_id, staf_id, staf_username, laporan_id, alasan)
      values (v_terlapor, auth.uid(), v_staf_username, v_pertama, btrim(p_alasan_peringatan));
    end if;
  end if;

  update public.laporan
  set status = case
        when p_hapus then 'reviewed'::public.status_laporan
        else 'dismissed'::public.status_laporan
      end,
      ditinjau_oleh = auth.uid(),
      ditinjau_oleh_username = v_staf_username,
      ditinjau_pada = now()
  where target_type = p_target and target_id = p_target_id and status = 'pending';
end;
$$;

create or replace function public.cabut_moderator(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_peran public.peran_staf;
begin
  if public.peran_staf_ini() is distinct from 'super_admin' then
    raise exception 'Khusus Super Admin' using errcode = '42501';
  end if;

  select peran into v_peran
  from public.staf
  where id = p_id
  for update;

  if not found then
    raise exception 'Moderator tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_peran <> 'moderator' then
    raise exception 'Hanya akun moderator yang bisa dicabut' using errcode = '22023';
  end if;

  if exists (select 1 from public.pengguna where id = p_id) then
    update public.pengguna
    set peran = 'anggota'
    where id = p_id;
    delete from public.staf where id = p_id;
    return 'promosi';
  end if;

  return 'undangan';
end;
$$;

revoke all on function public.cabut_moderator(uuid) from public, anon;
grant execute on function public.cabut_moderator(uuid) to authenticated;
