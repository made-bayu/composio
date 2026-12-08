-- Constraint smoke tests. Each block should fail with the noted message.
-- Run: docker exec -i supabase_db_fp_sbd_composio psql -U postgres -d postgres -v ON_ERROR_STOP=0 -f /tests/constraints.sql

\echo '--- expect: duplicate team name per branch (BR-05)'
insert into tim (cabang_id, ketua_nrp, nama_tim) values (1, '2210000005', 'Pohon Biner');

\echo '--- expect: one team per student per branch (BR-06)'
insert into anggota_tim (tim_id, nrp) values (2, '2210000001');

\echo '--- expect: branch cannot change after members join (BR-06)'
update tim set cabang_id = 3 where tim_id = 1;

\echo '--- expect: member count above maximum (BR-08)'
insert into anggota_tim (tim_id, nrp) values (1, '2210000006');

\echo '--- expect: leader must be a member (BR-07)'
insert into tim (cabang_id, ketua_nrp, nama_tim) values (2, '2210000005', 'Tanpa Ketua');

\echo '--- expect: member count below minimum (BR-08, checked at commit)'
begin;
do $$
declare
  v_tim int;
begin
  insert into tim (cabang_id, ketua_nrp, nama_tim)
    values (2, '2210000006', 'Satu Orang')
    returning tim_id into v_tim;
  insert into anggota_tim (tim_id, nrp) values (v_tim, '2210000006');
end $$;
commit;

\echo '--- expect: language not allowed on branch (BR-13)'
insert into submisi (partisipasi_id, bahasa_id, kode_soal, verdict)
values (1, 6, 'X', 'AC');

\echo '--- expect: login_key must equal NRP (BR-21)'
insert into akun (login_key, password_hash, mahasiswa_nrp)
values ('wrong-key', 'x', '2210000003');

\echo '--- expect: login_key must equal juri email (BR-21)'
insert into akun (login_key, password_hash, juri_id)
values ('wrong-key', 'x', 1);

\echo '--- expect: one actor only (BR-18)'
insert into akun (login_key, password_hash, mahasiswa_nrp, juri_id)
values ('2210000003', 'x', '2210000003', 3);

\echo '--- expect: duplicate login_key case-insensitive (BR-19)'
begin;
insert into akun (login_key, password_hash) values ('PanitiaX', 'x');
insert into akun (login_key, password_hash) values ('panitiax', 'x');
rollback;

\echo '--- expect: above-round skip denied (BR-11)'
insert into partisipasi_tahap (tim_id, tahap_id, status)
values (2, 2, 'berjalan');

\echo '--- done ---'
