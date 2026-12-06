-- Demo seed. All names, emails, and institutions are fictional.
-- Demo password for every account: composio123

begin;

insert into departemen (departemen_id, nama_departemen, fakultas) values
  (1, 'Informatika',            'Fakultas Teknologi Informasi'),
  (2, 'Sistem Informasi',       'Fakultas Teknologi Informasi'),
  (3, 'Sains Data',             'Fakultas Teknologi Informasi'),
  (4, 'Teknik Komputer',        'Fakultas Teknologi Informasi');

select setval('departemen_departemen_id_seq', 4, true);

insert into mahasiswa (nrp, departemen_id, nama_lengkap, email, no_hp, angkatan) values
  ('2210000001', 1, 'Arka Pradipta',     'arka.pradipta@example.com',    '081200000001', 2022),
  ('2210000002', 1, 'Bening Larasati',   'bening.larasati@example.com',  '081200000002', 2022),
  ('2210000003', 1, 'Cakra Wijaya',      'cakra.wijaya@example.com',     '081200000003', 2022),
  ('2210000004', 2, 'Dinda Maharani',    'dinda.maharani@example.com',   '081200000004', 2022),
  ('2210000005', 2, 'Eka Prasetya',      'eka.prasetya@example.com',     '081200000005', 2022),
  ('2210000006', 2, 'Farah Nadia',       'farah.nadia@example.com',      '081200000006', 2022),
  ('2210000007', 3, 'Galih Ramadhan',    'galih.ramadhan@example.com',   '081200000007', 2022),
  ('2210000008', 3, 'Hana Kusuma',       'hana.kusuma@example.com',      '081200000008', 2022),
  ('2210000009', 3, 'Irfan Maulana',     'irfan.maulana@example.com',    '081200000009', 2022),
  ('2210000010', 4, 'Jelita Anggraini',  'jelita.anggraini@example.com', '081200000010', 2022),
  ('2210000011', 4, 'Krisna Aditya',     'krisna.aditya@example.com',    '081200000011', 2022),
  ('2210000012', 4, 'Laras Sekar',       'laras.sekar@example.com',      '081200000012', 2022);

insert into edisi (edisi_id, tahun, tema, tgl_mulai, tgl_selesai) values
  (1, 2026, 'Akar Algoritma, Sistem Tangguh', '2026-11-12', '2026-11-28');

select setval('edisi_edisi_id_seq', 1, true);

insert into cabang_lomba
  (cabang_id, edisi_id, nama_cabang, kategori, biaya_daftar, kuota_tim, min_anggota, maks_anggota, batas_daftar)
values
  (1, 1, 'Competitive Programming', 'competitive_programming',  75000,  5, 1, 3, '2027-06-30'),
  (2, 1, 'Capture The Flag',        'ctf',                      75000, 20, 2, 3, '2027-06-30'),
  (3, 1, 'Hackathon',               'hackathon',               100000, 15, 2, 4, '2027-06-30'),
  (4, 1, 'Data Science',            'data_science',            100000, 15, 2, 3, '2027-06-30');

select setval('cabang_lomba_cabang_id_seq', 4, true);

insert into bahasa_pemrograman (bahasa_id, nama_bahasa, versi) values
  (1, 'C++',         '20'),
  (2, 'Python',      '3.12'),
  (3, 'Java',        '21'),
  (4, 'Rust',        '1.80'),
  (5, 'TypeScript',  '5.5'),
  (6, 'Go',          '1.23');

select setval('bahasa_pemrograman_bahasa_id_seq', 6, true);

insert into cabang_bahasa (cabang_id, bahasa_id) values
  (1, 1), (1, 2), (1, 3), (1, 4),
  (2, 2), (2, 1), (2, 6),
  (3, 5), (3, 2), (3, 6), (3, 3),
  (4, 2), (4, 4);

insert into tim (tim_id, cabang_id, ketua_nrp, nama_tim, tgl_daftar) values
  (1, 1, '2210000001', 'Pohon Biner',    '2026-11-01 09:15:00'),
  (2, 1, '2210000004', 'Serakah Hijau',  '2026-11-02 14:22:00'),
  (3, 1, '2210000007', 'Penunjuk Nol',   '2026-11-03 11:05:00'),
  (4, 2, '2210000010', 'Benteng Sandi',  '2026-11-02 16:40:00'),
  (5, 3, '2210000002', 'Kanopi Digital', '2026-11-03 08:30:00'),
  (6, 3, '2210000008', 'Jaring Hijau',   '2026-11-04 10:12:00'),
  (7, 4, '2210000011', 'Hutan Data',     '2026-11-04 13:50:00');

select setval('tim_tim_id_seq', 7, true);

insert into anggota_tim (tim_id, nrp, cabang_id) values
  (1, '2210000001', 1), (1, '2210000002', 1), (1, '2210000003', 1),
  (2, '2210000004', 1), (2, '2210000005', 1),
  (3, '2210000007', 1), (3, '2210000009', 1),
  (4, '2210000010', 2), (4, '2210000012', 2),
  (5, '2210000002', 3), (5, '2210000006', 3), (5, '2210000001', 3),
  (6, '2210000008', 3), (6, '2210000009', 3),
  (7, '2210000011', 4), (7, '2210000012', 4);

insert into pembayaran (pembayaran_id, tim_id, jumlah, metode, bukti_url, status, tgl_bayar) values
  (1, 1,  75000, 'va',       'https://bukti.example.com/inv-001.png', 'terverifikasi', '2026-11-01 10:05:00'),
  (2, 2,  75000, 'transfer', 'https://bukti.example.com/inv-002.png', 'terverifikasi', '2026-11-02 15:10:00'),
  (3, 3,  75000, 'e-wallet', 'https://bukti.example.com/inv-003.png', 'ditolak',       '2026-11-03 11:30:00'),
  (4, 4,  75000, 'va',       'https://bukti.example.com/inv-004.png', 'terverifikasi', '2026-11-02 17:00:00'),
  (5, 5, 100000, 'transfer', 'https://bukti.example.com/inv-005.png', 'terverifikasi', '2026-11-03 09:00:00'),
  (6, 6, 100000, 'e-wallet', 'https://bukti.example.com/inv-006.png', 'menunggu',      '2026-11-04 11:20:00'),
  (7, 7, 100000, 'va',       'https://bukti.example.com/inv-007.png', 'terverifikasi', '2026-11-04 14:15:00');

select setval('pembayaran_pembayaran_id_seq', 7, true);

insert into tahap (tahap_id, cabang_id, nama_tahap, urutan, tgl_pelaksanaan) values
  (1, 1, 'Penyisihan',           1, '2026-11-14'),
  (2, 1, 'Final',                2, '2026-11-28'),
  (3, 2, 'Penyisihan',           1, '2026-11-15'),
  (4, 2, 'Final',                2, '2026-11-28'),
  (5, 3, 'Pengumpulan Prototipe',1, '2026-11-20'),
  (6, 3, 'Demo Final',           2, '2026-11-28'),
  (7, 4, 'Pemodelan',            1, '2026-11-21');

select setval('tahap_tahap_id_seq', 7, true);

insert into partisipasi_tahap (partisipasi_id, tim_id, tahap_id, status) values
  (1, 1, 1, 'lolos'),
  (2, 2, 1, 'berjalan'),
  (3, 3, 1, 'gugur'),
  (4, 1, 2, 'berjalan'),
  (5, 4, 3, 'berjalan'),
  (6, 5, 5, 'berjalan'),
  (7, 6, 5, 'berjalan'),
  (8, 7, 7, 'berjalan');

select setval('partisipasi_tahap_partisipasi_id_seq', 8, true);

insert into submisi (submisi_id, partisipasi_id, bahasa_id, kode_soal, waktu_submit, verdict, repo_url) values
  (1,  1, 1, 'A', '2026-11-14 09:12:04', 'AC',  null),
  (2,  1, 1, 'B', '2026-11-14 09:38:19', 'WA',  null),
  (3,  1, 1, 'B', '2026-11-14 09:45:51', 'AC',  null),
  (4,  1, 2, 'C', '2026-11-14 10:21:10', 'AC',  null),
  (5,  2, 2, 'A', '2026-11-14 09:18:30', 'AC',  null),
  (6,  2, 3, 'B', '2026-11-14 09:59:11', 'TLE', null),
  (7,  2, 1, 'B', '2026-11-14 10:14:02', 'AC',  null),
  (8,  3, 2, 'A', '2026-11-14 10:40:00', 'RE',  null),
  (9,  5, 2, 'WEB-01', '2026-11-15 10:05:12', 'AC', null),
  (10, 5, 6, 'PWN-02', '2026-11-15 11:20:44', 'AC', null),
  (11, 6, 5, null, '2026-11-20 18:10:00', 'AC', 'https://github.com/example/kanopi-digital'),
  (12, 7, 6, null, '2026-11-20 19:45:00', 'AC', 'https://github.com/example/jaring-hijau'),
  (13, 8, 2, null, '2026-11-21 16:30:00', 'AC', 'https://github.com/example/hutan-data');

select setval('submisi_submisi_id_seq', 13, true);

insert into juri (juri_id, nama_juri, email, asal, keahlian) values
  (1, 'Dr. Anindya Prameswari', 'anindya.prameswari@example.com', 'dosen',    'Kecerdasan Buatan dan Sains Data'),
  (2, 'Raka Pratama',           'raka.pratama@example.com',       'alumni',   'Sistem Terdistribusi'),
  (3, 'Nadia Larasati',         'nadia.larasati@example.com',     'industri', 'Arsitektur Cloud dan MLOps');

select setval('juri_juri_id_seq', 3, true);

insert into penilaian (partisipasi_id, juri_id, skor, catatan) values
  (6, 1, 91.50, 'Arsitektur bersih dan integrasi basis data solid.'),
  (6, 2, 88.00, 'Antarmuka rapi, latensi API perlu dioptimalkan.'),
  (7, 2, 84.50, 'Ide kuat, dokumentasi belum lengkap.'),
  (8, 1, 93.00, 'Rekayasa fitur tajam dengan validasi ketat.');

insert into sponsor (sponsor_id, nama_perusahaan, bidang_industri, kontak_email) values
  (1, 'Awan Nusantara',   'Infrastruktur Cloud', 'partner@example.com'),
  (2, 'Studio Karya Kode','Rekayasa Perangkat Lunak', 'hello@example.com'),
  (3, 'Laboratorium Data','Analitik dan AI',    'sponsor@example.com'),
  (4, 'Kopi Kampus',      'Makanan dan Minuman','halo@example.com');

select setval('sponsor_sponsor_id_seq', 4, true);

insert into kontrak_sponsor (sponsor_id, edisi_id, paket, nilai_kontrak, tgl_kontrak) values
  (1, 1, 'platinum', 25000000, '2026-09-15'),
  (2, 1, 'gold',     12000000, '2026-09-28'),
  (3, 1, 'silver',    6000000, '2026-10-05'),
  (4, 1, 'bronze',    2500000, '2026-10-12');

-- Accounts: demo password is composio123 (bcrypt).
insert into akun (login_key, password_hash, mahasiswa_nrp, juri_id) values
  ('2210000001', '$2b$10$oJi6APsFWMtlkGSk.ZH4XO3Y1eP2/ASB7mtbmRg2.bld0EtMiOtk2', '2210000001', null),
  ('2210000004', '$2b$10$oJi6APsFWMtlkGSk.ZH4XO3Y1eP2/ASB7mtbmRg2.bld0EtMiOtk2', '2210000004', null),
  ('2210000002', '$2b$10$oJi6APsFWMtlkGSk.ZH4XO3Y1eP2/ASB7mtbmRg2.bld0EtMiOtk2', '2210000002', null),
  ('anindya.prameswari@example.com', '$2b$10$oJi6APsFWMtlkGSk.ZH4XO3Y1eP2/ASB7mtbmRg2.bld0EtMiOtk2', null, 1),
  ('raka.pratama@example.com',       '$2b$10$oJi6APsFWMtlkGSk.ZH4XO3Y1eP2/ASB7mtbmRg2.bld0EtMiOtk2', null, 2),
  ('nadia.larasati@example.com',     '$2b$10$oJi6APsFWMtlkGSk.ZH4XO3Y1eP2/ASB7mtbmRg2.bld0EtMiOtk2', null, 3),
  ('panitia1',                       '$2b$10$oJi6APsFWMtlkGSk.ZH4XO3Y1eP2/ASB7mtbmRg2.bld0EtMiOtk2', null, null);

commit;
