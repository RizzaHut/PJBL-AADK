begin;

create temporary table expected_user_counts (
  anggota bigint not null,
  teknisi bigint not null
) on commit drop;

insert into expected_user_counts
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

grant select on expected_user_counts to authenticated;

do $$
begin
  if not exists (select 1 from public.staf where peran = 'super_admin') then
    raise exception 'Admin dashboard test requires a super admin fixture';
  end if;
  if not has_function_privilege('authenticated', 'public.rangkuman_pengguna_admin()', 'EXECUTE')
    or has_function_privilege('anon', 'public.rangkuman_pengguna_admin()', 'EXECUTE') then
    raise exception 'Admin dashboard RPC grants are incorrect';
  end if;
  if (
    select p.prosecdef
    from pg_proc as p
    where p.oid = 'public.rangkuman_pengguna_admin()'::regprocedure
  ) then
    raise exception 'Admin dashboard RPC must run as invoker';
  end if;
end;
$$;

select set_config(
  'request.jwt.claim.sub',
  (select id::text from public.staf where peran = 'super_admin' limit 1),
  true
);
select set_config(
  'request.jwt.claims',
  jsonb_build_object(
    'sub', (select id::text from public.staf where peran = 'super_admin' limit 1),
    'role', 'authenticated'
  )::text,
  true
);
set local role authenticated;

do $$
declare
  actual record;
  expected record;
begin
  select * into actual from public.rangkuman_pengguna_admin();
  select * into expected from expected_user_counts;
  if actual.anggota <> expected.anggota or actual.teknisi <> expected.teknisi then
    raise exception 'Admin dashboard RPC returned incorrect user counts';
  end if;
end;
$$;

reset role;

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000999',
  true
);
select set_config(
  'request.jwt.claims',
  jsonb_build_object(
    'sub', '00000000-0000-4000-8000-000000000999',
    'role', 'authenticated'
  )::text,
  true
);
set local role authenticated;

do $$
begin
  begin
    perform 1 from public.rangkuman_pengguna_admin();
    raise exception 'Non-admin user unexpectedly accessed admin dashboard counts';
  exception
    when insufficient_privilege then null;
  end;
end;
$$;

rollback;
