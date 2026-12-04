create function public.rangkuman_pengguna_admin()
returns table (anggota bigint, teknisi bigint)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if public.peran_staf_ini() is distinct from 'super_admin' then
    raise exception 'Khusus Super Admin' using errcode = '42501';
  end if;

  return query
  select
    count(*) filter (where p.peran = 'anggota')::bigint,
    count(*) filter (where p.peran = 'teknisi')::bigint
  from public.pengguna as p
  where p.peran in ('anggota', 'teknisi')
    and not exists (
      select 1
      from public.staf as s
      where s.id = p.id
    );
end;
$$;

revoke all on function public.rangkuman_pengguna_admin() from public, anon;
grant execute on function public.rangkuman_pengguna_admin() to authenticated;
