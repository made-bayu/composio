-- =====================================================================
-- PDM (Physical Data Model) - Kompetisi Pemrograman "Composio"
-- 6 entitas domain: PESERTA, TAHAP_LOMBA, PANITIA, PENDAFTARAN,
--                   PEMBAYARAN, HASIL
-- 1 tabel pendukung: AKUN
-- Target: PostgreSQL 15+ (kompatibel Supabase)
--
-- Berkas ini identik dengan supabase/migrations/20261212000200_spec_schema.sql
-- (tanpa blok RLS dan tanpa BEGIN/COMMIT) supaya bisa langsung ditempel ke
-- tool ERD/PDM: dbdiagram, drawSQL, Vertabelo, pgAdmin, MySQL Workbench.
--
-- SARAN: jalankan di schema percobaan, jangan di "public" milik aplikasi.
--   create schema if not exists model_uji;
--   set search_path to model_uji;
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. PESERTA
-- Siswa/i SMA yang mendaftar sebagai peserta perorangan.
-- username_tlx: username akun TLX (tlx.toki.id). Lomba dikerjakan di TLX,
--               sehingga satu username hanya boleh dipakai satu peserta.
-- ---------------------------------------------------------------------
create table peserta (
  id_peserta     integer generated always as identity primary key,
  nama_peserta   varchar(120) not null,
  asal_sekolah   varchar(120) not null,
  email          varchar(120) not null,
  no_telepon     varchar(20)  not null,
  username_tlx   varchar(30)  not null,
  tanggal_daftar timestamptz  not null default now(),
  constraint peserta_email_uq unique (email),
  constraint peserta_email_format check (position('@' in email) > 1),
  constraint peserta_tlx_uq unique (username_tlx),
  constraint peserta_tlx_format check (username_tlx ~ '^[a-z0-9][a-z0-9._]{2,29}$')
);


-- ---------------------------------------------------------------------
-- 2. TAHAP_LOMBA
-- Babak lomba; biaya_pendaftaran adalah tarif per peserta pada tahap itu.
-- kuota_lolos = 0 berarti tahap tidak meloloskan siapa pun (mis. babak final).
-- ---------------------------------------------------------------------
create table tahap_lomba (
  id_tahap          integer generated always as identity primary key,
  nama_tahap        varchar(60) not null,
  mode_pelaksanaan  varchar(10) not null,
  biaya_pendaftaran numeric(12,2) not null,
  kuota_lolos       integer not null default 0,
  tanggal_mulai     date not null,
  tanggal_selesai   date not null,
  constraint tahap_nama_uq unique (nama_tahap),
  constraint tahap_mode_ck check (mode_pelaksanaan in ('Online', 'Offline')),
  constraint tahap_biaya_ck check (biaya_pendaftaran >= 0),
  constraint tahap_kuota_ck check (kuota_lolos >= 0),
  constraint tahap_tanggal_ck check (tanggal_selesai >= tanggal_mulai)
);


-- ---------------------------------------------------------------------
-- 3. PANITIA
-- Pengelola lomba: verifikasi pembayaran dan input hasil.
-- ---------------------------------------------------------------------
create table panitia (
  id_panitia   integer generated always as identity primary key,
  nama_panitia varchar(120) not null,
  divisi       varchar(60)  not null,
  jabatan      varchar(60)  not null,
  kontak       varchar(120) not null,
  constraint panitia_kontak_uq unique (kontak)
);


-- ---------------------------------------------------------------------
-- 4. PENDAFTARAN
-- Tabel asosiatif M:N antara PESERTA dan TAHAP_LOMBA.
-- UNIQUE (id_peserta, id_tahap) mencegah pendaftaran ganda.
-- Status: Menunggu Pembayaran | Terdaftar | Ditolak
-- ---------------------------------------------------------------------
create table pendaftaran (
  id_pendaftaran     integer generated always as identity primary key,
  id_peserta         integer not null,
  id_tahap           integer not null,
  tanggal_registrasi timestamptz not null default now(),
  status_pendaftaran varchar(30) not null default 'Menunggu Pembayaran',
  constraint pendaftaran_peserta_fk
    foreign key (id_peserta) references peserta (id_peserta)
    on update cascade on delete cascade,
  constraint pendaftaran_tahap_fk
    foreign key (id_tahap) references tahap_lomba (id_tahap)
    on update cascade on delete restrict,
  constraint pendaftaran_unik unique (id_peserta, id_tahap),
  constraint pendaftaran_status_ck
    check (status_pendaftaran in ('Menunggu Pembayaran', 'Terdaftar', 'Ditolak'))
);
create index pendaftaran_tahap_idx on pendaftaran (id_tahap);


-- ---------------------------------------------------------------------
-- 5. PEMBAYARAN
-- Tagihan per pendaftaran; diverifikasi panitia dan menjadi syarat
-- sebelum skor boleh diinput (dijaga trigger di sisi aplikasi DB).
-- id_panitia NULL = belum diverifikasi siapa pun.
-- ---------------------------------------------------------------------
create table pembayaran (
  id_pembayaran     integer generated always as identity primary key,
  id_pendaftaran    integer not null,
  id_panitia        integer,
  jumlah_bayar      numeric(12,2) not null,
  metode_pembayaran varchar(20) not null,
  tanggal_bayar     timestamptz not null default now(),
  status_verifikasi varchar(10) not null default 'Pending',
  constraint pembayaran_pendaftaran_fk
    foreign key (id_pendaftaran) references pendaftaran (id_pendaftaran)
    on update cascade on delete cascade,
  constraint pembayaran_panitia_fk
    foreign key (id_panitia) references panitia (id_panitia)
    on update cascade on delete set null,
  constraint pembayaran_jumlah_ck check (jumlah_bayar > 0),
  constraint pembayaran_metode_ck
    check (metode_pembayaran in ('transfer', 'e-wallet', 'virtual-account')),
  constraint pembayaran_status_ck
    check (status_verifikasi in ('Pending', 'Lunas', 'Ditolak'))
);
create index pembayaran_pendaftaran_idx on pembayaran (id_pendaftaran);
create index pembayaran_status_idx on pembayaran (status_verifikasi);


-- ---------------------------------------------------------------------
-- 6. HASIL
-- Relasi 1:1 dengan PENDAFTARAN (UNIQUE id_pendaftaran).
-- peringkat TIDAK disimpan (3NF); dihitung DENSE_RANK() oleh v_klasemen.
-- ---------------------------------------------------------------------
create table hasil (
  id_hasil        integer generated always as identity primary key,
  id_pendaftaran  integer not null,
  id_panitia      integer not null,
  skor            numeric(5,2) not null,
  waktu_input     timestamptz not null default now(),
  constraint hasil_pendaftaran_fk
    foreign key (id_pendaftaran) references pendaftaran (id_pendaftaran)
    on update cascade on delete cascade,
  constraint hasil_panitia_fk
    foreign key (id_panitia) references panitia (id_panitia)
    on update cascade on delete restrict,
  constraint hasil_pendaftaran_uq unique (id_pendaftaran),
  constraint hasil_skor_ck check (skor >= 0 and skor <= 100)
);


-- ---------------------------------------------------------------------
-- 7. AKUN (tabel pendukung autentikasi, bukan entitas domain)
-- Tepat satu di antara peserta_id / panitia_id terisi.
-- login_key unik tanpa membedakan huruf besar/kecil (unique index).
-- ---------------------------------------------------------------------
create table akun (
  akun_id       integer generated always as identity primary key,
  login_key     varchar(120) not null,
  password_hash varchar(255) not null,
  peserta_id    integer,
  panitia_id    integer,
  is_active     boolean not null default true,
  last_login    timestamptz,
  created_at    timestamptz not null default now(),
  constraint akun_peserta_fk
    foreign key (peserta_id) references peserta (id_peserta)
    on update cascade on delete cascade,
  constraint akun_panitia_fk
    foreign key (panitia_id) references panitia (id_panitia)
    on update cascade on delete cascade,
  constraint akun_peserta_uq unique (peserta_id),
  constraint akun_panitia_uq unique (panitia_id),
  constraint akun_satu_aktor check (
    (peserta_id is not null)::int + (panitia_id is not null)::int = 1
  )
);
create unique index akun_login_key_ci on akun (lower(login_key));


-- =====================================================================
-- Komentar objek (untuk dokumentasi otomatis di tool ERD)
-- =====================================================================
comment on table peserta     is 'Siswa/i SMA yang mendaftar sebagai peserta perorangan.';
comment on column peserta.username_tlx is 'Username akun TLX (tlx.toki.id); satu username hanya untuk satu peserta.';
comment on table tahap_lomba is 'Babak lomba; biaya_pendaftaran adalah tarif per peserta pada tahap tersebut.';
comment on table panitia     is 'Pengelola lomba: verifikasi pembayaran dan input hasil.';
comment on table pendaftaran is 'Satu baris = satu peserta pada satu tahap; mencegah pendaftaran ganda lewat UNIQUE.';
comment on table pembayaran  is 'Tagihan per pendaftaran; diverifikasi panitia dan menjadi syarat input hasil.';
comment on table hasil       is 'Skor per pendaftaran. Peringkat TIDAK disimpan (3NF); dihitung oleh v_klasemen.';
comment on table akun        is 'Kredensial login; tepat satu dari peserta_id / panitia_id terisi.';


-- =====================================================================
-- Ringkasan model
--   Tabel        : 7  (6 entitas domain + 1 pendukung)
--   Primary key  : 7
--   Unique       : 8  (+1 unique index pada lower(login_key))
--   Check        : 12
--   Foreign key  : 8
--   Index        : 4  (1 pendaftaran, 2 pembayaran, 1 akun)
--
-- Perilaku ON DELETE
--   pendaftaran.id_peserta      -> peserta       CASCADE  (riwayat ikut hapus)
--   pendaftaran.id_tahap        -> tahap_lomba   RESTRICT (tahap bertransaksi)
--   pembayaran.id_pendaftaran   -> pendaftaran   CASCADE
--   pembayaran.id_panitia       -> panitia       SET NULL (jejak uang tetap)
--   hasil.id_pendaftaran        -> pendaftaran   CASCADE
--   hasil.id_panitia            -> panitia       RESTRICT (penanggung jawab skor)
--   akun.peserta_id             -> peserta       CASCADE
--   akun.panitia_id             -> panitia       CASCADE
-- =====================================================================
