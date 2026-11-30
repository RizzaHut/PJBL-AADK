alter table public.pengajuan_teknisi
  drop constraint if exists pengajuan_teknisi_pengguna_id_fkey;
alter table public.pengajuan_teknisi
  add constraint pengajuan_teknisi_pengguna_id_fkey
  foreign key (pengguna_id) references public.pengguna(id) on delete cascade;

alter table public.tutorial
  drop constraint if exists tutorial_penulis_id_fkey;
alter table public.tutorial
  add constraint tutorial_penulis_id_fkey
  foreign key (penulis_id) references public.pengguna(id) on delete cascade;

alter table public.baca_tutorial
  drop constraint if exists baca_tutorial_pengguna_id_fkey;
alter table public.baca_tutorial
  add constraint baca_tutorial_pengguna_id_fkey
  foreign key (pengguna_id) references public.pengguna(id) on delete cascade;

alter table public.postingan_forum
  drop constraint if exists postingan_forum_penulis_id_fkey;
alter table public.postingan_forum
  add constraint postingan_forum_penulis_id_fkey
  foreign key (penulis_id) references public.pengguna(id) on delete cascade;

alter table public.komentar_tutorial
  drop constraint if exists komentar_tutorial_penulis_id_fkey;
alter table public.komentar_tutorial
  add constraint komentar_tutorial_penulis_id_fkey
  foreign key (penulis_id) references public.pengguna(id) on delete cascade;

alter table public.komentar_forum
  drop constraint if exists komentar_forum_penulis_id_fkey;
alter table public.komentar_forum
  add constraint komentar_forum_penulis_id_fkey
  foreign key (penulis_id) references public.pengguna(id) on delete cascade;

alter table public.suka_postingan
  drop constraint if exists suka_postingan_pengguna_id_fkey;
alter table public.suka_postingan
  add constraint suka_postingan_pengguna_id_fkey
  foreign key (pengguna_id) references public.pengguna(id) on delete cascade;

alter table public.baca_postingan
  drop constraint if exists baca_postingan_pengguna_id_fkey;
alter table public.baca_postingan
  add constraint baca_postingan_pengguna_id_fkey
  foreign key (pengguna_id) references public.pengguna(id) on delete cascade;

alter table public.laporan
  add column if not exists pelapor_username text,
  add column if not exists terlapor_username text;

update public.laporan l
set pelapor_username = coalesce(l.pelapor_username, p.username)
from public.pengguna p
where l.pelapor_id = p.id;

update public.laporan l
set terlapor_username = coalesce(l.terlapor_username, p.username)
from public.pengguna p
where l.terlapor_id = p.id;

alter table public.laporan
  drop constraint if exists laporan_pelapor_id_fkey;
alter table public.laporan
  alter column pelapor_id drop not null;
alter table public.laporan
  add constraint laporan_pelapor_id_fkey
  foreign key (pelapor_id) references public.pengguna(id) on delete set null;

alter table public.peringatan
  add column if not exists penerima_username text,
  add column if not exists penerima_email text;

update public.peringatan p
set penerima_username = coalesce(p.penerima_username, u.username),
    penerima_email = coalesce(p.penerima_email, u.email)
from public.pengguna u
where p.pengguna_id = u.id;

alter table public.peringatan
  alter column pengguna_id drop not null;
alter table public.peringatan
  drop constraint if exists peringatan_pengguna_id_fkey;
alter table public.peringatan
  add constraint peringatan_pengguna_id_fkey
  foreign key (pengguna_id) references public.pengguna(id) on delete set null;

alter table public.peringatan
  drop constraint if exists peringatan_laporan_id_fkey;
alter table public.peringatan
  add constraint peringatan_laporan_id_fkey
  foreign key (laporan_id) references public.laporan(id) on delete cascade;

create or replace function public.sebelum_pengguna_dihapus()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.laporan
  set pelapor_username = case
        when pelapor_id = old.id then coalesce(pelapor_username, old.username)
        else pelapor_username
      end,
      terlapor_username = case
        when terlapor_id = old.id then coalesce(terlapor_username, old.username)
        else terlapor_username
      end,
      terlapor_id = case
        when terlapor_id = old.id then null
        else terlapor_id
      end
  where pelapor_id = old.id or terlapor_id = old.id;

  update public.peringatan
  set penerima_username = coalesce(penerima_username, old.username),
      penerima_email = coalesce(penerima_email, old.email)
  where pengguna_id = old.id;

  update public.laporan l
  set status = 'dismissed'::public.status_laporan,
      ditinjau_oleh = null,
      ditinjau_oleh_username = 'Sistem',
      ditinjau_pada = now()
  where l.status = 'pending'
    and (
      (l.target_type = 'postingan_forum' and exists (
        select 1 from public.postingan_forum p
        where p.id = l.target_id and p.penulis_id = old.id
      ))
      or (l.target_type = 'komentar_forum' and exists (
        select 1
        from public.komentar_forum k
        left join public.postingan_forum p on p.id = k.postingan_id
        where k.id = l.target_id and (k.penulis_id = old.id or p.penulis_id = old.id)
      ))
      or (l.target_type = 'komentar_tutorial' and exists (
        select 1
        from public.komentar_tutorial k
        left join public.tutorial t on t.id = k.tutorial_id
        where k.id = l.target_id and (k.penulis_id = old.id or t.penulis_id = old.id)
      ))
    );

  return old;
end;
$$;

drop trigger if exists trg_sebelum_pengguna_dihapus on public.pengguna;
create trigger trg_sebelum_pengguna_dihapus
  before delete on public.pengguna
  for each row execute function public.sebelum_pengguna_dihapus();

revoke all on function public.sebelum_pengguna_dihapus() from public, anon, authenticated;
