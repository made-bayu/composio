-- Composio core schema: 16 domain tables.
-- PostgreSQL 15+ (Supabase compatible).

create table if not exists departemen (
  departemen_id   serial primary key,
  nama_departemen varchar(100) not null unique,
  fakultas        varchar(100) not null
);

create table if not exists mahasiswa (
  nrp           char(10) primary key,
  departemen_id int not null references departemen(departemen_id),
  nama_lengkap  varchar(120) not null,
  email         varchar(120) not null unique,
  no_hp         varchar(20) not null,
  angkatan      smallint not null check (angkatan >= 2015)
);

create table if not exists edisi (
  edisi_id    serial primary key,
  tahun       smallint not null unique,
  tema        varchar(150),
  tgl_mulai   date not null,
  tgl_selesai date not null,
  check (tgl_selesai >= tgl_mulai)
);

create table if not exists cabang_lomba (
  cabang_id    serial primary key,
  edisi_id     int not null references edisi(edisi_id),
  nama_cabang  varchar(100) not null,
  kategori     varchar(25) not null check (kategori in ('competitive_programming', 'ctf', 'hackathon', 'data_science')),
  biaya_daftar numeric(12,2) not null check (biaya_daftar >= 0),
  kuota_tim    int not null check (kuota_tim > 0),
  min_anggota  smallint not null check (min_anggota >= 1),
  maks_anggota smallint not null check (maks_anggota >= min_anggota),
  batas_daftar date not null,
  unique (edisi_id, nama_cabang)
);

create table if not exists tim (
  tim_id     serial primary key,
  cabang_id  int not null references cabang_lomba(cabang_id),
  ketua_nrp  char(10) not null references mahasiswa(nrp),
  nama_tim   varchar(80) not null,
  tgl_daftar timestamp not null default now(),
  unique (cabang_id, nama_tim),
  unique (tim_id, cabang_id)
);

create table if not exists anggota_tim (
  tim_id    int not null,
  nrp       char(10) not null references mahasiswa(nrp),
  cabang_id int not null,
  primary key (tim_id, nrp),
  foreign key (tim_id, cabang_id) references tim(tim_id, cabang_id) on delete cascade,
  unique (nrp, cabang_id)
);

create table if not exists pembayaran (
  pembayaran_id serial primary key,
  tim_id        int not null references tim(tim_id) on delete cascade,
  jumlah        numeric(12,2) not null check (jumlah > 0),
  metode        varchar(20) check (metode in ('transfer', 'e-wallet', 'va')),
  bukti_url     varchar(255),
  status        varchar(15) not null default 'menunggu' check (status in ('menunggu', 'terverifikasi', 'ditolak')),
  tgl_bayar     timestamp not null default now()
);

create table if not exists tahap (
  tahap_id        serial primary key,
  cabang_id       int not null references cabang_lomba(cabang_id),
  nama_tahap      varchar(50) not null,
  urutan          smallint not null check (urutan >= 1),
  tgl_pelaksanaan date,
  unique (cabang_id, urutan)
);

create table if not exists partisipasi_tahap (
  partisipasi_id serial primary key,
  tim_id         int not null references tim(tim_id) on delete cascade,
  tahap_id       int not null references tahap(tahap_id),
  status          varchar(10) not null default 'berjalan' check (status in ('berjalan', 'lolos', 'gugur')),
  unique (tim_id, tahap_id)
);

create table if not exists bahasa_pemrograman (
  bahasa_id  serial primary key,
  nama_bahasa varchar(30) not null,
  versi       varchar(20) not null,
  unique (nama_bahasa, versi)
);

create table if not exists cabang_bahasa (
  cabang_id int not null references cabang_lomba(cabang_id) on delete cascade,
  bahasa_id int not null references bahasa_pemrograman(bahasa_id),
  primary key (cabang_id, bahasa_id)
);

create table if not exists submisi (
  submisi_id     serial primary key,
  partisipasi_id int not null references partisipasi_tahap(partisipasi_id) on delete cascade,
  bahasa_id      int not null references bahasa_pemrograman(bahasa_id),
  kode_soal      varchar(10),
  waktu_submit   timestamp not null default now(),
  verdict        varchar(10) not null default 'pending' check (verdict in ('pending', 'AC', 'WA', 'TLE', 'RE', 'CE')),
  repo_url       varchar(255)
);

create table if not exists juri (
  juri_id    serial primary key,
  nama_juri  varchar(120) not null,
  email      varchar(120) not null unique,
  asal       varchar(10) not null check (asal in ('dosen', 'alumni', 'industri')),
  keahlian   varchar(100)
);

create table if not exists penilaian (
  partisipasi_id int not null references partisipasi_tahap(partisipasi_id) on delete cascade,
  juri_id        int not null references juri(juri_id),
  skor           numeric(5,2) not null check (skor >= 0 and skor <= 100),
  catatan        text,
  primary key (partisipasi_id, juri_id)
);

create table if not exists sponsor (
  sponsor_id      serial primary key,
  nama_perusahaan varchar(150) not null unique,
  bidang_industri varchar(80),
  kontak_email    varchar(120) not null
);

create table if not exists kontrak_sponsor (
  sponsor_id    int not null references sponsor(sponsor_id),
  edisi_id      int not null references edisi(edisi_id),
  paket         varchar(10) not null check (paket in ('platinum', 'gold', 'silver', 'bronze')),
  nilai_kontrak numeric(14,2) not null check (nilai_kontrak > 0),
  tgl_kontrak   date not null,
  primary key (sponsor_id, edisi_id)
);
