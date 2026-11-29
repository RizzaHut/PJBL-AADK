begin;

create temporary table workflow_test_results (
  test_name text primary key,
  passed boolean not null
) on commit drop;

do $$
declare
  run_id uuid := gen_random_uuid();
  admin_id uuid := gen_random_uuid();
  promoted_moderator_id uuid := gen_random_uuid();
  invited_moderator_id uuid := gen_random_uuid();
  member_id uuid := gen_random_uuid();
  approved_applicant_id uuid := gen_random_uuid();
  rejected_applicant_id uuid := gen_random_uuid();
  owned_post_id uuid := gen_random_uuid();
  content_report_id uuid;
  reporter_report_id uuid;
  member_application_id uuid;
  approved_application_id uuid;
  rejected_application_id uuid;
  member_username text := 'dbtest_member_' || substr(run_id::text, 1, 8);
  approved_username text := 'dbtest_approved_' || substr(run_id::text, 1, 8);
  rejected_username text := 'dbtest_rejected_' || substr(run_id::text, 1, 8);
  topic public.tag_topik;
  rpc_result text;
  deleted_rows integer;
begin
  select enumlabel::public.tag_topik
  into topic
  from pg_enum
  where enumtypid = 'public.tag_topik'::regtype
  order by enumsortorder
  limit 1;

  if topic is null then
    raise exception 'No forum topic enum value exists';
  end if;

  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values (
    admin_id, 'authenticated', 'authenticated',
    'dbtest-admin-' || run_id::text || '@example.invalid', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'tipe_akun', 'staf',
      'username', 'dbtest_admin_' || substr(run_id::text, 1, 8),
      'peran', 'super_admin'
    ),
    now(), now()
  );

  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values (
    promoted_moderator_id, 'authenticated', 'authenticated',
    'dbtest-promoted-' || run_id::text || '@example.invalid', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'tipe_akun', 'staf',
      'username', 'dbtest_promoted_' || substr(run_id::text, 1, 8),
      'peran', 'moderator'
    ),
    now(), now()
  );

  insert into public.pengguna (id, username, email, jenis_kelamin)
  values (
    promoted_moderator_id,
    'dbtest_promoted_' || substr(run_id::text, 1, 8),
    'dbtest-promoted-' || run_id::text || '@example.invalid',
    'laki_laki'
  );

  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values (
    invited_moderator_id, 'authenticated', 'authenticated',
    'dbtest-invited-' || run_id::text || '@example.invalid', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'tipe_akun', 'staf',
      'username', 'dbtest_invited_' || substr(run_id::text, 1, 8),
      'peran', 'moderator'
    ),
    now(), now()
  );

  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values (
    member_id, 'authenticated', 'authenticated',
    'dbtest-member-' || run_id::text || '@example.invalid', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'tipe_akun', 'pengguna',
      'username', member_username,
      'jenis_kelamin', 'laki_laki'
    ),
    now(), now()
  );

  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values (
    approved_applicant_id, 'authenticated', 'authenticated',
    'dbtest-approved-' || run_id::text || '@example.invalid', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'tipe_akun', 'pengguna',
      'username', approved_username,
      'jenis_kelamin', 'laki_laki'
    ),
    now(), now()
  );

  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values (
    rejected_applicant_id, 'authenticated', 'authenticated',
    'dbtest-rejected-' || run_id::text || '@example.invalid', '',
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'tipe_akun', 'pengguna',
      'username', rejected_username,
      'jenis_kelamin', 'laki_laki'
    ),
    now(), now()
  );

  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', admin_id, 'role', 'authenticated')::text,
    true
  );

  rpc_result := public.cabut_moderator(promoted_moderator_id);
  if rpc_result <> 'promosi'
     or not exists (
       select 1 from public.pengguna
       where id = promoted_moderator_id and peran = 'anggota'
     )
     or exists (select 1 from public.staf where id = promoted_moderator_id) then
    raise exception 'Promoted moderator revocation test failed';
  end if;
  insert into workflow_test_results values ('promoted_moderator_revoked_to_member', true);

  rpc_result := public.cabut_moderator(invited_moderator_id);
  if rpc_result <> 'undangan'
     or not exists (select 1 from public.staf where id = invited_moderator_id) then
    raise exception 'Invited moderator revocation test failed';
  end if;

  delete from auth.users where id = invited_moderator_id;
  if exists (select 1 from public.staf where id = invited_moderator_id) then
    raise exception 'Invited moderator Auth cleanup test failed';
  end if;
  insert into workflow_test_results values ('invited_moderator_auth_cleanup', true);

  perform set_config('request.jwt.claim.sub', approved_applicant_id::text, true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', approved_applicant_id, 'role', 'authenticated')::text,
    true
  );
  approved_application_id := public.ajukan_teknisi(
    approved_applicant_id::text || '/proof.png',
    'foto'
  );

  perform set_config('request.jwt.claim.sub', rejected_applicant_id::text, true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', rejected_applicant_id, 'role', 'authenticated')::text,
    true
  );
  rejected_application_id := public.ajukan_teknisi(
    'https://evidence.example.invalid/proof',
    'tautan'
  );

  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', admin_id, 'role', 'authenticated')::text,
    true
  );

  perform public.setujui_pengajuan(approved_application_id);
  if not exists (
    select 1
    from public.pengajuan_teknisi
    where id = approved_application_id
      and status = 'approved'
      and ditinjau_oleh = admin_id
      and ditinjau_oleh_username like 'dbtest_admin_%'
  ) or not exists (
    select 1 from public.pengguna
    where id = approved_applicant_id and peran = 'teknisi'
  ) then
    raise exception 'Technician application approval test failed';
  end if;
  insert into workflow_test_results values ('technician_application_approved', true);

  perform public.tolak_pengajuan(rejected_application_id, '  Bukti tidak cukup  ');
  if not exists (
    select 1
    from public.pengajuan_teknisi
    where id = rejected_application_id
      and status = 'rejected'
      and alasan_penolakan = 'Bukti tidak cukup'
      and ditinjau_oleh = admin_id
      and cooldown_sampai > now() + interval '29 days'
      and cooldown_sampai < now() + interval '31 days'
  ) then
    raise exception 'Technician application rejection test failed';
  end if;
  insert into workflow_test_results values ('technician_application_rejected', true);

  begin
    perform public.tolak_pengajuan(rejected_application_id, '  ');
    raise exception 'Blank rejection reason was accepted';
  exception
    when sqlstate '22023' then
      insert into workflow_test_results values ('blank_rejection_reason_rejected', true);
  end;

  insert into public.postingan_forum (id, penulis_id, judul, isi, topik)
  values (owned_post_id, member_id, 'Database test fixture', 'Temporary fixture', topic);

  insert into public.laporan (
    pelapor_id, terlapor_id, target_type, target_id, alasan,
    judul_konten, cuplikan_konten
  )
  values (
    approved_applicant_id, member_id, 'postingan_forum', owned_post_id,
    'Temporary fixture report', 'Database test fixture', 'Temporary fixture'
  )
  returning id into content_report_id;

  insert into public.laporan (
    pelapor_id, terlapor_id, target_type, target_id, alasan,
    judul_konten, cuplikan_konten
  )
  values (
    member_id, approved_applicant_id, 'postingan_forum', gen_random_uuid(),
    'Temporary reporter fixture', 'Temporary report', 'Temporary fixture'
  )
  returning id into reporter_report_id;

  insert into public.peringatan (pengguna_id, staf_id, laporan_id, alasan)
  values (member_id, admin_id, content_report_id, 'Temporary fixture warning');

  perform set_config('request.jwt.claim.sub', member_id::text, true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', member_id, 'role', 'authenticated')::text,
    true
  );
  member_application_id := public.ajukan_teknisi(
    member_id::text || '/proof.png',
    'foto'
  );

  delete from auth.users where id = member_id;
  get diagnostics deleted_rows = row_count;
  if deleted_rows <> 1 then
    raise exception 'Member Auth deletion fixture was not deleted';
  end if;

  if exists (select 1 from public.pengguna where id = member_id)
     or exists (select 1 from public.postingan_forum where id = owned_post_id)
     or exists (select 1 from public.pengajuan_teknisi where id = member_application_id) then
    raise exception 'Member-owned database cascade test failed';
  end if;
  insert into workflow_test_results values ('member_delete_cascades_owned_data', true);

  if not exists (
    select 1
    from public.laporan
    where id = content_report_id
      and status = 'dismissed'
      and ditinjau_oleh is null
      and ditinjau_oleh_username = 'Sistem'
      and terlapor_id is null
      and terlapor_username = member_username
  ) or not exists (
    select 1
    from public.laporan
    where id = reporter_report_id
      and pelapor_id is null
      and pelapor_username = member_username
  ) then
    raise exception 'Member deletion report snapshot test failed';
  end if;
  insert into workflow_test_results values ('member_delete_preserves_report_snapshots', true);

  if not exists (
    select 1
    from public.peringatan
    where pengguna_id is null
      and penerima_username = member_username
      and penerima_email = 'dbtest-member-' || run_id::text || '@example.invalid'
  ) then
    raise exception 'Member deletion warning snapshot test failed';
  end if;
  insert into workflow_test_results values ('member_delete_preserves_warning_snapshot', true);
end;
$$;

select test_name, passed
from workflow_test_results
order by test_name;

rollback;
