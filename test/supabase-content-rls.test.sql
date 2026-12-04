begin;

create temporary table content_test_results (
  test_name text primary key,
  passed boolean not null
) on commit drop;

create temporary table content_test_context (
  console_id uuid not null,
  technician_id uuid not null,
  member_a_id uuid not null,
  member_b_id uuid not null,
  moderator_id uuid not null,
  other_tutorial_id uuid not null,
  other_post_id uuid not null,
  other_comment_id uuid not null,
  created_tutorial_id uuid,
  created_post_id uuid not null
) on commit drop;

grant select, insert, update on content_test_results to anon, authenticated;
grant select, insert, update on content_test_context to anon, authenticated;

do $$
declare
  v_technician uuid := '00000000-0000-4000-8000-000000000101';
  v_member_a uuid := '00000000-0000-4000-8000-000000000102';
  v_member_b uuid := '00000000-0000-4000-8000-000000000103';
  v_moderator uuid := '00000000-0000-4000-8000-000000000104';
  v_other_tutorial uuid := '00000000-0000-4000-8000-000000000201';
  v_other_step uuid := '00000000-0000-4000-8000-000000000202';
  v_other_post uuid := '00000000-0000-4000-8000-000000000203';
  v_other_comment uuid := '00000000-0000-4000-8000-000000000204';
  v_created_post uuid := '00000000-0000-4000-8000-000000000205';
  v_topic public.tag_topik;
  v_console uuid;
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'konsol'
      and column_name = 'url_gambar_kartu'
  ) or not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'konsol'
      and column_name = 'url_gambar_banner'
  ) then
    raise exception 'Console card and detail banner image fields must be separate';
  end if;
  insert into content_test_results values ('console_card_and_detail_images_are_separate', true);

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'listing_photos_delete_super_admin'
      and cmd = 'DELETE'
  ) then
    raise exception 'Super admin listing image cleanup policy is missing';
  end if;
  insert into content_test_results values ('super_admin_can_delete_listing_images', true);

  if exists (
    select 1 from auth.users
    where id in (v_technician, v_member_a, v_member_b, v_moderator)
       or email in (
         'dbtest-content-tech@example.invalid',
         'dbtest-content-a@example.invalid',
         'dbtest-content-b@example.invalid',
         'dbtest-content-mod@example.invalid'
       )
  ) or exists (
    select 1 from public.pengguna
    where id in (v_technician, v_member_a, v_member_b, v_moderator)
       or username in (
         'dbtest_content_tech',
         'dbtest_content_a',
         'dbtest_content_b'
       )
  ) or exists (
    select 1 from public.staf
    where id = v_moderator or username = 'dbtest_content_mod'
  ) or exists (
    select 1 from public.tutorial where id = v_other_tutorial
  ) or exists (
    select 1 from public.langkah_tutorial where id = v_other_step
  ) or exists (
    select 1 from public.postingan_forum
    where id in (
      v_other_post,
      '00000000-0000-4000-8000-000000000205'
    )
  ) or exists (
    select 1 from public.komentar_forum
    where id in (v_other_comment, '00000000-0000-4000-8000-000000000206',
                 '00000000-0000-4000-8000-000000000207')
  ) then
    raise exception 'Content test fixture IDs or names already exist; refusing to run';
  end if;

  select enumlabel::public.tag_topik
  into v_topic
  from pg_enum
  where enumtypid = 'public.tag_topik'::regtype
  order by enumsortorder
  limit 1;

  select id into v_console from public.konsol order by dibuat_pada limit 1;
  if v_topic is null or v_console is null then
    raise exception 'Content test needs a forum topic and console fixture';
  end if;

  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values
    (
      v_technician, 'authenticated', 'authenticated',
      'dbtest-content-tech@example.invalid', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"tipe_akun":"pengguna","username":"dbtest_content_tech","jenis_kelamin":"laki_laki"}'::jsonb,
      now(), now()
    ),
    (
      v_member_a, 'authenticated', 'authenticated',
      'dbtest-content-a@example.invalid', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"tipe_akun":"pengguna","username":"dbtest_content_a","jenis_kelamin":"laki_laki"}'::jsonb,
      now(), now()
    ),
    (
      v_member_b, 'authenticated', 'authenticated',
      'dbtest-content-b@example.invalid', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"tipe_akun":"pengguna","username":"dbtest_content_b","jenis_kelamin":"laki_laki"}'::jsonb,
      now(), now()
    ),
    (
      v_moderator, 'authenticated', 'authenticated',
      'dbtest-content-mod@example.invalid', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"tipe_akun":"staf","username":"dbtest_content_mod","peran":"moderator"}'::jsonb,
      now(), now()
    );

  update public.pengguna set peran = 'teknisi' where id = v_technician;
  update public.pengguna
  set pfp_url = v_member_b::text || '/avatar.png'
  where id = v_member_b;

  insert into public.tutorial (
    id, konsol_id, penulis_id, judul, tingkat_kesulitan, estimasi_waktu, item
  )
  values (
    v_other_tutorial, v_console, v_member_b,
    'dbtest other tutorial', 'mudah', '15_menit', array['fixture']
  );

  insert into public.langkah_tutorial (id, tutorial_id, nomor_langkah, judul, deskripsi)
  values (v_other_step, v_other_tutorial, 1, 'Fixture title', 'fixture step');

  insert into public.postingan_forum (id, penulis_id, judul, isi, topik)
  values (
    v_other_post, v_member_b, 'dbtest other post', 'fixture post', v_topic
  );

  insert into public.komentar_forum (id, penulis_id, postingan_id, isi)
  values (v_other_comment, v_member_b, v_other_post, 'fixture comment');

  insert into content_test_context (
    console_id, technician_id, member_a_id, member_b_id, moderator_id,
    other_tutorial_id, other_post_id, other_comment_id, created_post_id
  )
  values (
    v_console, v_technician, v_member_a, v_member_b, v_moderator,
    v_other_tutorial, v_other_post, v_other_comment, v_created_post
  );
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000102","role":"authenticated"}',
  true
);
set local role authenticated;

insert into public.postingan_forum (id, penulis_id, judul, isi, topik)
select created_post_id, member_a_id, 'dbtest own post', 'fixture post',
       (select enumlabel::public.tag_topik from pg_enum
        where enumtypid = 'public.tag_topik'::regtype order by enumsortorder limit 1)
from content_test_context;

do $$
declare
  v_affected integer;
  v_stats record;
  v_other_post uuid;
  v_member_a uuid;
  v_member_b uuid;
  v_own_post uuid;
  v_other_comment uuid;
  v_comment_id uuid := '00000000-0000-4000-8000-000000000206';
  v_own_comment_id uuid := '00000000-0000-4000-8000-000000000207';
  v_other_tutorial uuid;
begin
  select other_post_id, member_a_id, member_b_id, created_post_id,
         other_comment_id, other_tutorial_id
  into v_other_post, v_member_a, v_member_b, v_own_post, v_other_comment, v_other_tutorial
  from content_test_context;

  if not exists (select 1 from public.postingan_forum where id = v_other_post)
     or not exists (select 1 from public.tutorial where id = v_other_tutorial) then
    raise exception 'Public content read failed for authenticated member';
  end if;
  insert into content_test_results values ('member_reads_public_content', true);

  if not exists (
    select 1
    from public.komentar_forum as comment
    join public.pengguna as author on author.id = comment.penulis_id
    where comment.id = (select other_comment_id from content_test_context)
      and author.pfp_url = v_member_b::text || '/avatar.png'
  ) then
    raise exception 'Comment author profile photo was not readable';
  end if;
  insert into content_test_results values ('forum_comment_author_avatar_is_readable', true);

  insert into public.komentar_forum (id, penulis_id, postingan_id, isi)
  values (v_comment_id, v_member_a, v_other_post, 'member comment');

  update public.komentar_forum set isi = 'member comment edited'
  where id = v_comment_id and penulis_id = v_member_a;
  get diagnostics v_affected = row_count;
  if v_affected <> 1 then
    raise exception 'Comment owner update failed';
  end if;

  update public.komentar_forum set isi = 'unauthorized edit'
  where id = v_other_comment;
  get diagnostics v_affected = row_count;
  if v_affected <> 0 then
    raise exception 'Member changed another account comment';
  end if;
  insert into content_test_results values ('member_cannot_edit_other_comment', true);

  delete from public.komentar_forum where id = v_other_comment;
  get diagnostics v_affected = row_count;
  if v_affected <> 0 then
    raise exception 'Member deleted another account comment';
  end if;

  begin
    insert into public.postingan_forum (penulis_id, judul, isi, topik)
    select v_member_b, 'dbtest invalid author', 'fixture',
           (select enumlabel::public.tag_topik from pg_enum
            where enumtypid = 'public.tag_topik'::regtype order by enumsortorder limit 1);
    raise exception 'Forum insert accepted another author';
  exception
    when insufficient_privilege then
      insert into content_test_results values ('member_cannot_impersonate_post_author', true);
  end;

  insert into public.suka_postingan (pengguna_id, postingan_id)
  values (v_member_a, v_other_post);
  begin
    insert into public.suka_postingan (pengguna_id, postingan_id)
    values (v_member_a, v_other_post);
    raise exception 'Duplicate like was accepted';
  exception
    when unique_violation then
      insert into content_test_results values ('forum_like_is_unique', true);
  end;

  insert into public.baca_postingan (pengguna_id, postingan_id)
  values (v_member_a, v_other_post);
  begin
    insert into public.baca_postingan (pengguna_id, postingan_id)
    values (v_member_a, v_other_post);
    raise exception 'Duplicate post read was accepted';
  exception
    when unique_violation then
      insert into content_test_results values ('forum_read_is_unique', true);
  end;

  insert into public.baca_tutorial (pengguna_id, tutorial_id)
  values (v_member_a, v_other_tutorial);
  begin
    insert into public.baca_tutorial (pengguna_id, tutorial_id)
    values (v_member_a, v_other_tutorial);
    raise exception 'Duplicate tutorial read was accepted';
  exception
    when unique_violation then
      insert into content_test_results values ('tutorial_read_is_unique', true);
  end;

  select stats.*
  into v_stats
  from content_test_context as context
  cross join lateral public.daftar_postingan_forum(
    array[context.other_post_id], null, null, 'latest', 1, 0
  ) as stats;
  if not found then
    raise exception 'Authenticated forum statistics query returned no row';
  end if;
  if v_stats.jumlah_suka <> 1
    or v_stats.jumlah_komentar <> 2
    or v_stats.jumlah_pembaca <> 1
    or not v_stats.disukai_oleh_saya
    or v_stats.penulis_foto is distinct from v_member_b::text || '/avatar.png'
    or v_stats.total_count <> 1 then
    raise exception 'Authenticated forum statistics query returned incorrect values: likes %, comments %, readers %, liked %, avatar %, total %',
      v_stats.jumlah_suka, v_stats.jumlah_komentar, v_stats.jumlah_pembaca,
      v_stats.disukai_oleh_saya, v_stats.penulis_foto, v_stats.total_count;
  end if;
  insert into content_test_results values ('forum_stats_include_private_read_counts', true);

  insert into public.komentar_forum (id, penulis_id, postingan_id, isi)
  values (v_own_comment_id, v_member_a, v_own_post, 'comment for own post');

  begin
    insert into public.postingan_forum (penulis_id, judul, isi, topik)
    select v_member_a, 'dbtest too long', repeat('x', 5001),
           (select enumlabel::public.tag_topik from pg_enum
            where enumtypid = 'public.tag_topik'::regtype order by enumsortorder limit 1);
    raise exception 'Forum accepted a post over the content limit';
  exception
    when check_violation then
      insert into content_test_results values ('forum_rejects_overlong_post', true);
  end;

  begin
    insert into public.komentar_forum (penulis_id, postingan_id, isi)
    values (v_member_a, v_own_post, repeat('x', 1001));
    raise exception 'Forum accepted an overlong comment';
  exception
    when check_violation then
      insert into content_test_results values ('forum_rejects_overlong_comment', true);
  end;
end;
$$;

reset role;

select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

do $$
declare
  v_stats record;
begin
  select stats.*
  into v_stats
  from content_test_context as context
  cross join lateral public.daftar_postingan_forum(
    array[context.other_post_id], null, null, 'latest', 1, 0
  ) as stats;
  if not found then
    raise exception 'Anonymous forum statistics query returned no row';
  end if;
  if v_stats.jumlah_pembaca <> 1 or v_stats.disukai_oleh_saya then
    raise exception 'Anonymous forum statistics query exposed incorrect state';
  end if;
  insert into content_test_results values ('anonymous_forum_stats_are_aggregate_only', true);
end;
$$;

reset role;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000101","role":"authenticated"}',
  true
);
set local role authenticated;

do $$
declare
  v_console uuid;
  v_technician uuid;
  v_other_tutorial uuid;
  v_tutorial uuid;
  v_affected integer;
  v_member_b uuid;
begin
  select console_id, technician_id, other_tutorial_id
  into v_console, v_technician, v_other_tutorial
  from content_test_context;

  v_tutorial := public.simpan_tutorial(
    null,
    v_console,
    'dbtest technician tutorial',
    'mudah',
    '15_menit',
    array['fixture tool'],
    null,
    jsonb_build_array(jsonb_build_object(
      'judul', 'Prepare console',
      'deskripsi', 'first step',
      'url_gambar', v_technician::text || '/step-one.png'
    ))
  );

  update content_test_context set created_tutorial_id = v_tutorial;
  if not exists (
    select 1 from public.langkah_tutorial
    where tutorial_id = v_tutorial and nomor_langkah = 1
      and judul = 'Prepare console'
      and url_gambar = v_technician::text || '/step-one.png'
  ) or not exists (
    select 1 from public.tutorial
    where id = v_tutorial and penulis_id = v_technician
  ) then
    raise exception 'Technician tutorial creation failed';
  end if;

  v_tutorial := public.simpan_tutorial(
    v_tutorial,
    v_console,
    'dbtest technician tutorial updated',
    'sedang',
    '30_menit',
    array['fixture tool', 'second tool'],
    'fixture warning',
    jsonb_build_array(
      jsonb_build_object(
        'judul', 'Remove cover',
        'deskripsi', 'updated first step',
        'url_gambar', null
      ),
      jsonb_build_object(
        'judul', 'Replace component',
        'deskripsi', 'updated second step',
        'url_gambar', v_technician::text || '/step-two.png'
      )
    )
  );

  if (not exists (
        select 1 from public.tutorial
        where id = v_tutorial and judul = 'dbtest technician tutorial updated'
          and tingkat_kesulitan = 'sedang' and estimasi_waktu = '30_menit'
      )
      or (select count(*) from public.langkah_tutorial where tutorial_id = v_tutorial) <> 2
      or not exists (
        select 1 from public.langkah_tutorial
        where tutorial_id = v_tutorial and nomor_langkah = 2
          and judul = 'Replace component'
          and url_gambar = v_technician::text || '/step-two.png'
      )) then
    raise exception 'Technician tutorial update and step replacement failed';
  end if;
  insert into content_test_results values ('technician_creates_and_updates_tutorial', true);

  begin
    perform public.simpan_tutorial(
      null, v_console, 'invalid image path', 'mudah', '15_menit',
      array['fixture tool'], null,
      jsonb_build_array(jsonb_build_object(
        'judul', 'Invalid path',
        'deskripsi', 'invalid path',
        'url_gambar', 'another-user/step.png'
      ))
    );
    raise exception 'Tutorial accepted image path outside owner folder';
  exception
    when sqlstate '22023' then
      insert into content_test_results values ('tutorial_rejects_foreign_image_path', true);
  end;

  begin
    perform public.simpan_tutorial(
      null, v_console, 'invalid steps value', 'mudah', '15_menit',
      array['fixture tool'], null, '{"step":"not an array"}'::jsonb
    );
    raise exception 'Tutorial accepted steps that were not an array';
  exception
    when sqlstate '22023' then
      insert into content_test_results values ('tutorial_rejects_non_array_steps', true);
  end;

  begin
    perform public.simpan_tutorial(
      null, v_console, 'missing step title', 'mudah', '15_menit',
      array['fixture tool'], null,
      jsonb_build_array(jsonb_build_object(
        'judul', ' ',
        'deskripsi', 'step without title',
        'url_gambar', null
      ))
    );
    raise exception 'Tutorial accepted a blank step title';
  exception
    when sqlstate '22023' then
      insert into content_test_results values ('tutorial_requires_step_title', true);
  end;

  begin
    perform public.simpan_tutorial(
      null, v_console, 'long step title', 'mudah', '15_menit',
      array['fixture tool'], null,
      jsonb_build_array(jsonb_build_object(
        'judul', repeat('x', 121),
        'deskripsi', 'step',
        'url_gambar', null
      ))
    );
    raise exception 'Tutorial accepted an overlong step title';
  exception
    when sqlstate '22023' then
      insert into content_test_results values ('tutorial_rejects_overlong_step_title', true);
  end;

  select member_b_id into v_member_b from content_test_context;
  begin
    insert into public.tutorial (
      konsol_id, penulis_id, judul, tingkat_kesulitan, estimasi_waktu, item
    )
    values (
      v_console, v_member_b, 'technician author spoof', 'mudah', '15_menit', array['fixture tool']
    );
    raise exception 'Technician inserted a tutorial for another author';
  exception
    when insufficient_privilege then
      insert into content_test_results values ('technician_cannot_impersonate_tutorial_author', true);
  end;

  begin
    perform public.simpan_tutorial(
      v_other_tutorial, v_console, 'unauthorized update', 'mudah', '15_menit',
      array['fixture tool'], null,
      jsonb_build_array(jsonb_build_object(
        'judul', 'Unauthorized step',
        'deskripsi', 'step',
        'url_gambar', null
      ))
    );
    raise exception 'Tutorial RPC updated another author tutorial';
  exception
    when sqlstate 'P0002' then
      insert into content_test_results values ('tutorial_rpc_rejects_other_author', true);
  end;

  update public.tutorial set judul = 'unauthorized direct update'
  where id = v_other_tutorial;
  get diagnostics v_affected = row_count;
  if v_affected <> 0 then
    raise exception 'Technician directly changed another author tutorial';
  end if;
  insert into content_test_results values ('tutorial_rls_blocks_other_author_update', true);
end;
$$;

reset role;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000102","role":"authenticated"}',
  true
);
set local role authenticated;

do $$
declare
  v_tutorial uuid;
  v_member uuid;
  v_report uuid;
  v_affected integer;
begin
  select created_tutorial_id, member_a_id
  into v_tutorial, v_member
  from content_test_context;

  begin
    insert into public.tutorial (
      konsol_id, penulis_id, judul, tingkat_kesulitan, estimasi_waktu, item
    )
    select console_id, v_member, 'unauthorized member tutorial',
           'mudah', '15_menit', array['fixture tool']
    from content_test_context;
    raise exception 'Member inserted a tutorial';
  exception
    when insufficient_privilege then
      insert into content_test_results values ('member_cannot_insert_tutorial', true);
  end;

  update public.tutorial set judul = 'unauthorized member edit'
  where id = v_tutorial;
  get diagnostics v_affected = row_count;
  if v_affected <> 0 then
    raise exception 'Member edited technician tutorial';
  end if;

  insert into public.komentar_tutorial (penulis_id, tutorial_id, isi)
  values (v_member, v_tutorial, 'tutorial comment fixture');
  insert into public.baca_tutorial (pengguna_id, tutorial_id)
  values (v_member, v_tutorial);
  insert into content_test_results values ('member_comments_and_reads_tutorial', true);

  v_report := public.buat_laporan(
    'tutorial',
    (select other_tutorial_id from content_test_context),
    'fixture tutorial report'
  );
  if not exists (
    select 1 from public.laporan
    where id = v_report
      and target_type = 'tutorial'
      and target_id = (select other_tutorial_id from content_test_context)
      and terlapor_id = (select member_b_id from content_test_context)
  ) then
    raise exception 'Member tutorial report did not preserve its content snapshot';
  end if;
  insert into content_test_results values ('member_can_report_another_users_tutorial', true);
end;
$$;

reset role;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000104', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000104","role":"authenticated"}',
  true
);
set local role authenticated;

do $$
declare
  v_comment uuid := '00000000-0000-4000-8000-000000000207';
  v_affected integer;
begin
  perform public.tangani_laporan(
    'tutorial',
    (select other_tutorial_id from content_test_context),
    true,
    null
  );
  if not exists (
    select 1 from public.laporan
    where target_type = 'tutorial'
      and target_id = (select other_tutorial_id from content_test_context)
      and status = 'reviewed'
  ) or exists (
    select 1 from public.tutorial
    where id = (select other_tutorial_id from content_test_context)
  ) or exists (
    select 1 from public.langkah_tutorial
    where tutorial_id = (select other_tutorial_id from content_test_context)
  ) then
    raise exception 'Moderator could not remove reported tutorial and its steps';
  end if;
  insert into content_test_results values ('moderator_can_remove_reported_tutorial', true);

  delete from public.komentar_forum where id = v_comment;
  get diagnostics v_affected = row_count;
  if v_affected <> 1 then
    raise exception 'Moderator could not delete a forum comment';
  end if;
  insert into content_test_results values ('moderator_can_delete_forum_comment', true);
end;
$$;

reset role;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000103', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000103","role":"authenticated"}',
  true
);
set local role authenticated;

do $$
declare
  v_post uuid;
  v_comment uuid;
  v_affected integer;
begin
  select other_post_id, other_comment_id
  into v_post, v_comment
  from content_test_context;

  update public.postingan_forum set judul = 'dbtest post updated'
  where id = v_post and penulis_id = auth.uid();
  get diagnostics v_affected = row_count;
  if v_affected <> 1 then
    raise exception 'Forum post owner update failed';
  end if;

  delete from public.postingan_forum where id = v_post and penulis_id = auth.uid();
  get diagnostics v_affected = row_count;
  if v_affected <> 1
     or exists (select 1 from public.komentar_forum where postingan_id = v_post)
     or exists (select 1 from public.suka_postingan where postingan_id = v_post)
     or exists (select 1 from public.baca_postingan where postingan_id = v_post) then
    raise exception 'Forum post deletion cascade failed';
  end if;
  insert into content_test_results values ('forum_owner_delete_cascades_related_rows', true);
end;
$$;

reset role;

select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

do $$
declare
  v_post uuid;
  v_tutorial uuid;
  v_affected integer;
begin
  select created_post_id, created_tutorial_id
  into v_post, v_tutorial
  from content_test_context;

  if not exists (select 1 from public.postingan_forum where id = v_post)
     or not exists (select 1 from public.tutorial where id = v_tutorial) then
    raise exception 'Anonymous public content read failed';
  end if;
  insert into content_test_results values ('anonymous_can_read_public_content', true);

  begin
    insert into public.postingan_forum (penulis_id, judul, isi, topik)
    values (
      '00000000-0000-4000-8000-000000000999',
      'anonymous write attempt', 'anonymous write attempt content',
      (select enumlabel::public.tag_topik from pg_enum
       where enumtypid = 'public.tag_topik'::regtype order by enumsortorder limit 1)
    );
    raise exception 'Anonymous user created a forum post';
  exception
    when insufficient_privilege then
      insert into content_test_results values ('anonymous_cannot_create_forum_post', true);
  end;

  begin
    insert into public.komentar_forum (penulis_id, postingan_id, isi)
    values ('00000000-0000-4000-8000-000000000999', v_post, 'anonymous write attempt');
    raise exception 'Anonymous user created a forum comment';
  exception
    when insufficient_privilege then
      insert into content_test_results values ('anonymous_cannot_create_forum_comment', true);
  end;

  begin
    delete from public.postingan_forum where id = v_post;
    get diagnostics v_affected = row_count;
    if v_affected <> 0 then
      raise exception 'Anonymous user deleted a forum post';
    end if;
    insert into content_test_results values ('anonymous_cannot_delete_forum_post', true);
  exception
    when insufficient_privilege then
      insert into content_test_results values ('anonymous_cannot_delete_forum_post', true);
  end;
end;
$$;

reset role;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000101","role":"authenticated"}',
  true
);
set local role authenticated;

do $$
declare
  v_tutorial uuid;
  v_affected integer;
begin
  select created_tutorial_id into v_tutorial from content_test_context;

  delete from public.tutorial where id = v_tutorial and penulis_id = auth.uid();
  get diagnostics v_affected = row_count;
  if v_affected <> 1
     or exists (select 1 from public.langkah_tutorial where tutorial_id = v_tutorial)
     or exists (select 1 from public.komentar_tutorial where tutorial_id = v_tutorial)
     or exists (select 1 from public.baca_tutorial where tutorial_id = v_tutorial) then
    raise exception 'Tutorial owner delete cascade failed';
  end if;
  insert into content_test_results values ('tutorial_owner_delete_cascades_related_rows', true);
end;
$$;

reset role;

select test_name, passed
from content_test_results
order by test_name;

rollback;
