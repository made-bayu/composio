-- Dummy data for demos, screenshots, and the report's DML chapter.
-- Password for every account: composio123
-- Peserta logins: their e-mail. Panitia logins: panitia1 / panitia2 / panitia3.

begin;

-- ---------------------------------------------------------------------------
-- Peserta (10)
-- ---------------------------------------------------------------------------
insert into peserta (id_peserta, nama_peserta, asal_sekolah, email, no_telepon, username_tlx, tanggal_daftar)
overriding system value
values
  (1,  'Anindya Prameswari', 'SMAN 1 Surabaya',   'anindya.prameswari@example.com', '081230000001', 'anindya_pr',   '2026-11-20 09:10:00+07'),
  (2,  'Bagas Prakoso',      'SMAN 2 Surabaya',   'bagas.prakoso@example.com',      '081230000002', 'bagas.prakoso', '2026-11-20 10:25:00+07'),
  (3,  'Citra Maharani',     'SMAN 5 Surabaya',   'citra.maharani@example.com',     '081230000003', 'citra_mhr',    '2026-11-21 08:40:00+07'),
  (4,  'Dimas Saputra',      'SMAN 1 Sidoarjo',   'dimas.saputra@example.com',      '081230000004', 'dimassptr',    '2026-11-21 13:05:00+07'),
  (5,  'Elina Kusuma',       'SMAN 3 Malang',     'elina.kusuma@example.com',       '081230000005', 'elina.kusuma', '2026-11-22 19:30:00+07'),
  (6,  'Fajar Ramadhan',     'SMAN 1 Gresik',     'fajar.ramadhan@example.com',     '081230000006', 'fajar.rmd',    '2026-11-23 07:55:00+07'),
  (7,  'Gita Larasati',      'SMAN 2 Sidoarjo',   'gita.larasati@example.com',      '081230000007', 'gita_lrs',     '2026-11-24 15:15:00+07'),
  (8,  'Harya Wibowo',       'SMAN 1 Mojokerto',  'harya.wibowo@example.com',       '081230000008', 'haryawbw',     '2026-11-25 11:00:00+07'),
  (9,  'Intan Permata',      'SMAN 4 Surabaya',   'intan.permata@example.com',      '081230000009', 'intan.permata', '2026-11-26 16:45:00+07'),
  (10, 'Joko Santoso',       'SMAN 1 Lamongan',   'joko.santoso@example.com',       '081230000010', 'jokosantoso',  '2026-11-27 20:20:00+07');

-- ---------------------------------------------------------------------------
-- Panitia (3)
-- ---------------------------------------------------------------------------
insert into panitia (id_panitia, nama_panitia, divisi, jabatan, kontak)
overriding system value
values
  (1, 'Raka Pratama',      'Acara',              'Ketua Panitia',      'raka.pratama@example.com'),
  (2, 'Sinta Dewi',        'Keuangan',           'Bendahara',          'sinta.dewi@example.com'),
  (3, 'Yudha Firmansyah',  'Sistem Informasi',   'Koordinator Sistem', 'yudha.firmansyah@example.com');

-- ---------------------------------------------------------------------------
-- Tahap lomba (2)
-- ---------------------------------------------------------------------------
insert into tahap_lomba (id_tahap, nama_tahap, mode_pelaksanaan, biaya_pendaftaran, kuota_lolos, tanggal_mulai, tanggal_selesai)
overriding system value
values
  (1, 'Penyisihan Online', 'Online',  50000.00, 6, '2026-12-20', '2026-12-21'),
  (2, 'Final Offline',     'Offline', 100000.00, 3, '2027-01-10', '2027-01-10');

-- ---------------------------------------------------------------------------
-- Pendaftaran Penyisihan (10)
-- ---------------------------------------------------------------------------
insert into pendaftaran (id_pendaftaran, id_peserta, id_tahap, tanggal_registrasi, status_pendaftaran)
overriding system value
values
  (1,  1,  1, '2026-11-25 09:30:00+07', 'Terdaftar'),
  (2,  2,  1, '2026-11-25 11:10:00+07', 'Terdaftar'),
  (3,  3,  1, '2026-11-26 08:20:00+07', 'Terdaftar'),
  (4,  4,  1, '2026-11-26 14:45:00+07', 'Terdaftar'),
  (5,  5,  1, '2026-11-27 10:05:00+07', 'Terdaftar'),
  (6,  6,  1, '2026-11-27 16:30:00+07', 'Terdaftar'),
  (7,  7,  1, '2026-11-28 09:00:00+07', 'Menunggu Pembayaran'),
  (8,  8,  1, '2026-11-28 13:40:00+07', 'Ditolak'),
  (9,  9,  1, '2026-11-29 08:15:00+07', 'Terdaftar'),
  (10, 10, 1, '2026-11-29 19:50:00+07', 'Terdaftar');

-- ---------------------------------------------------------------------------
-- Pembayaran Penyisihan (10)
-- ---------------------------------------------------------------------------
insert into pembayaran (id_pembayaran, id_pendaftaran, id_panitia, jumlah_bayar, metode_pembayaran, tanggal_bayar, status_verifikasi)
overriding system value
values
  (1,  1,  2, 50000.00, 'transfer',        '2026-11-25 10:00:00+07', 'Lunas'),
  (2,  2,  2, 50000.00, 'e-wallet',        '2026-11-25 12:00:00+07', 'Lunas'),
  (3,  3,  2, 50000.00, 'virtual-account', '2026-11-26 09:00:00+07', 'Lunas'),
  (4,  4,  2, 50000.00, 'transfer',        '2026-11-26 15:20:00+07', 'Lunas'),
  (5,  5,  2, 50000.00, 'e-wallet',        '2026-11-27 11:00:00+07', 'Lunas'),
  (6,  6,  2, 50000.00, 'transfer',        '2026-11-27 17:10:00+07', 'Lunas'),
  (7,  7,  null, 50000.00, 'virtual-account', '2026-11-28 09:30:00+07', 'Pending'),
  (8,  8,  2, 50000.00, 'transfer',        '2026-11-28 14:00:00+07', 'Ditolak'),
  (9,  9,  2, 50000.00, 'e-wallet',        '2026-11-29 09:00:00+07', 'Lunas'),
  (10, 10, 2, 50000.00, 'virtual-account', '2026-11-29 20:30:00+07', 'Lunas');

-- ---------------------------------------------------------------------------
-- Hasil Penyisihan (8 peserta lunas)
-- ---------------------------------------------------------------------------
insert into hasil (id_hasil, id_pendaftaran, id_panitia, skor, waktu_input)
overriding system value
values
  (1, 1,  3, 92.00, '2026-12-21 16:00:00+07'),
  (2, 2,  3, 88.00, '2026-12-21 16:05:00+07'),
  (3, 3,  3, 85.00, '2026-12-21 16:10:00+07'),
  (4, 4,  3, 79.00, '2026-12-21 16:15:00+07'),
  (5, 5,  3, 74.00, '2026-12-21 16:20:00+07'),
  (6, 6,  3, 68.00, '2026-12-21 16:25:00+07'),
  (7, 9,  3, 61.00, '2026-12-21 16:30:00+07'),
  (8, 10, 3, 55.00, '2026-12-21 16:35:00+07');

-- ---------------------------------------------------------------------------
-- Pendaftaran Final (top 6 Penyisihan). Peserta 6 masih Pending.
-- ---------------------------------------------------------------------------
insert into pendaftaran (id_pendaftaran, id_peserta, id_tahap, tanggal_registrasi, status_pendaftaran)
overriding system value
values
  (11, 1, 2, '2026-12-22 09:00:00+07', 'Terdaftar'),
  (12, 2, 2, '2026-12-22 09:30:00+07', 'Terdaftar'),
  (13, 3, 2, '2026-12-22 10:00:00+07', 'Terdaftar'),
  (14, 4, 2, '2026-12-22 10:30:00+07', 'Terdaftar'),
  (15, 5, 2, '2026-12-22 11:00:00+07', 'Terdaftar'),
  (16, 6, 2, '2026-12-22 11:30:00+07', 'Menunggu Pembayaran');

insert into pembayaran (id_pembayaran, id_pendaftaran, id_panitia, jumlah_bayar, metode_pembayaran, tanggal_bayar, status_verifikasi)
overriding system value
values
  (11, 11, 2, 100000.00, 'transfer',        '2026-12-22 09:15:00+07', 'Lunas'),
  (12, 12, 2, 100000.00, 'virtual-account', '2026-12-22 09:45:00+07', 'Lunas'),
  (13, 13, 2, 100000.00, 'e-wallet',        '2026-12-22 10:10:00+07', 'Lunas'),
  (14, 14, 2, 100000.00, 'transfer',        '2026-12-22 10:40:00+07', 'Lunas'),
  (15, 15, 2, 100000.00, 'e-wallet',        '2026-12-22 11:10:00+07', 'Lunas'),
  (16, 16, null, 100000.00, 'transfer',     '2026-12-22 11:40:00+07', 'Pending');

-- ---------------------------------------------------------------------------
-- Hasil Final (4 dari 5 peserta lunas; satu sengaja kosong untuk demo input)
-- ---------------------------------------------------------------------------
insert into hasil (id_hasil, id_pendaftaran, id_panitia, skor, waktu_input)
overriding system value
values
  (9,  11, 3, 95.00, '2027-01-10 15:00:00+07'),
  (10, 12, 3, 90.00, '2027-01-10 15:05:00+07'),
  (11, 13, 3, 87.00, '2027-01-10 15:10:00+07'),
  (12, 14, 3, 80.00, '2027-01-10 15:15:00+07');

-- ---------------------------------------------------------------------------
-- Akun login (10 peserta + 3 panitia)
-- ---------------------------------------------------------------------------
insert into akun (akun_id, login_key, password_hash, peserta_id, panitia_id)
overriding system value
values
  (1,  'anindya.prameswari@example.com', '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', 1,  null),
  (2,  'bagas.prakoso@example.com',      '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', 2,  null),
  (3,  'citra.maharani@example.com',     '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', 3,  null),
  (4,  'dimas.saputra@example.com',      '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', 4,  null),
  (5,  'elina.kusuma@example.com',       '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', 5,  null),
  (6,  'fajar.ramadhan@example.com',     '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', 6,  null),
  (7,  'gita.larasati@example.com',      '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', 7,  null),
  (8,  'harya.wibowo@example.com',       '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', 8,  null),
  (9,  'intan.permata@example.com',      '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', 9,  null),
  (10, 'joko.santoso@example.com',       '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', 10, null),
  (11, 'panitia1', '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', null, 1),
  (12, 'panitia2', '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', null, 2),
  (13, 'panitia3', '$2b$10$QkAhp9jmZOSYWkWUnv9vsOvbQWZ4KL7fTeZIv0TLLvTcJfggBOZIG', null, 3);

-- Identity sequences must continue after the explicit ids above.
select setval(pg_get_serial_sequence('peserta',     'id_peserta'),     (select max(id_peserta)     from peserta));
select setval(pg_get_serial_sequence('panitia',     'id_panitia'),     (select max(id_panitia)     from panitia));
select setval(pg_get_serial_sequence('tahap_lomba', 'id_tahap'),       (select max(id_tahap)       from tahap_lomba));
select setval(pg_get_serial_sequence('pendaftaran', 'id_pendaftaran'), (select max(id_pendaftaran) from pendaftaran));
select setval(pg_get_serial_sequence('pembayaran',  'id_pembayaran'),  (select max(id_pembayaran)  from pembayaran));
select setval(pg_get_serial_sequence('hasil',       'id_hasil'),       (select max(id_hasil)       from hasil));
select setval(pg_get_serial_sequence('akun',        'akun_id'),        (select max(akun_id)        from akun));

commit;
