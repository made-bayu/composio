# PDM, CDM, dan ERD — Composio

Bahan untuk menggambar model data di tool apa pun (dbdiagram, drawSQL, Vertabelo, pgAdmin, MySQL Workbench, Mermaid Live). Semua isi di bawah **identik** dengan `supabase/migrations/20261212000200_spec_schema.sql`.

| Model | Isi | Bagian |
|---|---|---|
| **CDM** (Conceptual) | entitas + relasi saja, tanpa atribut | §1 |
| **PDM** (Physical) | DDL PostgreSQL lengkap: kolom, tipe, PK, FK, CHECK, UNIQUE, index | §2 |
| **ERD** (Logical/Physical) | atribut + kunci + kardinalitas, format Mermaid | §3 |
| Bonus | DBML untuk dbdiagram.io | §4 |

Cakupan: **6 entitas domain** (`PESERTA`, `TAHAP_LOMBA`, `PANITIA`, `PENDAFTARAN`, `PEMBAYARAN`, `HASIL`) + **1 tabel pendukung** (`AKUN`).

---

## 1. CDM — Conceptual Data Model

CDM hanya menjawab "objek apa yang dicatat dan bagaimana hubungannya", tanpa memikirkan tipe data.

### 1.1 Diagram (Mermaid)

```mermaid
erDiagram
  PESERTA ||--o{ PENDAFTARAN : "mendaftar"
  TAHAP_LOMBA ||--o{ PENDAFTARAN : "diikuti"
  PENDAFTARAN ||--o{ PEMBAYARAN : "ditagih"
  PENDAFTARAN ||--o| HASIL : "dinilai"
  PANITIA |o--o{ PEMBAYARAN : "memverifikasi"
  PANITIA ||--o{ HASIL : "menginput"
  PESERTA ||--o| AKUN : "memiliki akun"
  PANITIA ||--o| AKUN : "memiliki akun"
```

### 1.2 Tabel relasi

| No | Entitas 1 | Kardinalitas | Entitas 2 | Nama relasi | Implementasi fisik |
|---|---|---|---|---|---|
| 1 | PESERTA | 1 — 0..N | PENDAFTARAN | mendaftar | `pendaftaran.id_peserta` |
| 2 | TAHAP_LOMBA | 1 — 0..N | PENDAFTARAN | diikuti | `pendaftaran.id_tahap` |
| 3 | PENDAFTARAN | 1 — 0..N | PEMBAYARAN | ditagih | `pembayaran.id_pendaftaran` |
| 4 | PENDAFTARAN | 1 — 0..1 | HASIL | dinilai | `hasil.id_pendaftaran` (UNIQUE) |
| 5 | PANITIA | 0..1 — 0..N | PEMBAYARAN | memverifikasi | `pembayaran.id_panitia` (nullable) |
| 6 | PANITIA | 1 — 0..N | HASIL | menginput | `hasil.id_panitia` |
| 7 | PESERTA | 1 — 0..1 | AKUN | memiliki akun | `akun.peserta_id` (UNIQUE) |
| 8 | PANITIA | 1 — 0..1 | AKUN | memiliki akun | `akun.panitia_id` (UNIQUE) |

### 1.3 Aturan bisnis yang membentuk model

1. **PESERTA × TAHAP_LOMBA adalah M:N** dan dipecah oleh PENDAFTARAN (tabel asosiatif). `UNIQUE (id_peserta, id_tahap)` membuat satu peserta hanya boleh sekali pada satu tahap.
2. **PENDAFTARAN × HASIL adalah 1:1.** `UNIQUE (id_pendaftaran)` di tabel HASIL menegakkan satu nilai per pendaftaran.
3. **PANITIA memverifikasi banyak PEMBAYARAN**, tetapi penghapusan panitia tidak boleh menghapus riwayat uang → FK `ON DELETE SET NULL`.
4. **PANITIA menginput banyak HASIL**, dan skor tidak boleh kehilangan penanggung jawab → FK `ON DELETE RESTRICT`.
5. **PERINGKAT tidak pernah disimpan.** Ia atribut turunan dari `skor` (dan `waktu_input` sebagai penentu seri), dihitung `DENSE_RANK()` di view `v_klasemen`. Menyimpannya berarti melanggar 3NF dan menciptakan anomali saat skor dikoreksi.
6. **AKUN memisahkan kredensial dari identitas.** Tepat satu di antara `peserta_id` / `panitia_id` terisi, ditegakkan `CHECK akun_satu_aktor`.
7. **`username_tlx` adalah atribut atomik PESERTA**, bukan entitas baru dan tidak diduplikasi ke PENDAFTARAN/HASIL.

---

## 2. PDM — Physical Data Model (SQL PostgreSQL)

Tempel blok berikut ke tool ERD untuk menghasilkan diagram fisik otomatis. Ditulis tanpa `BEGIN/COMMIT` dan tanpa RLS supaya parser tool tidak tersandung.

> **Saran aman:** jalankan di schema percobaan, bukan di `public` milik aplikasi.
> ```sql
> create schema if not exists model_uji;
> set search_path to model_uji;
> ```

### 2.1 DDL lengkap

Berkas siap pakai: **`docs/pdm-cdm-erd.sql`** (sudah diuji jalan di PostgreSQL 17.12: 7 tabel, 7 PK, 8 UNIQUE, 12 CHECK, 8 FK, 4 index).

```sql
-- =====================================================================
-- PDM: Kompetisi Pemrograman "Composio" - 6 entitas + akun
-- PostgreSQL 15+
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. PESERTA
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
-- 4. PENDAFTARAN  (M:N PESERTA x TAHAP_LOMBA)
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
-- 6. HASIL  (1:1 dengan PENDAFTARAN)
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
-- 7. AKUN  (tabel pendukung autentikasi, bukan entitas domain)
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
```

### 2.2 Komentar objek (opsional, untuk dokumentasi tool)

```sql
comment on table peserta     is 'Siswa/i SMA yang mendaftar sebagai peserta perorangan.';
comment on column peserta.username_tlx is 'Username akun TLX (tlx.toki.id); satu username hanya untuk satu peserta.';
comment on table tahap_lomba is 'Babak lomba; biaya_pendaftaran adalah tarif per peserta pada tahap tersebut.';
comment on table panitia     is 'Pengelola lomba: verifikasi pembayaran dan input hasil.';
comment on table pendaftaran is 'Satu baris = satu peserta pada satu tahap; mencegah pendaftaran ganda lewat UNIQUE.';
comment on table pembayaran  is 'Tagihan per pendaftaran; diverifikasi panitia dan menjadi syarat input hasil.';
comment on table hasil       is 'Skor per pendaftaran. Peringkat TIDAK disimpan (3NF); dihitung oleh v_klasemen.';
comment on table akun        is 'Kredensial login; tepat satu dari peserta_id / panitia_id terisi.';
```

### 2.3 Rekap kunci dan perilaku hapus

| Tabel | Primary key | Foreign key | ON DELETE |
|---|---|---|---|
| `peserta` | `id_peserta` | — | — |
| `tahap_lomba` | `id_tahap` | — | — |
| `panitia` | `id_panitia` | — | — |
| `pendaftaran` | `id_pendaftaran` | `id_peserta` → `peserta` | **CASCADE** |
| `pendaftaran` | | `id_tahap` → `tahap_lomba` | **RESTRICT** |
| `pembayaran` | `id_pembayaran` | `id_pendaftaran` → `pendaftaran` | **CASCADE** |
| `pembayaran` | | `id_panitia` → `panitia` | **SET NULL** |
| `hasil` | `id_hasil` | `id_pendaftaran` → `pendaftaran` | **CASCADE** |
| `hasil` | | `id_panitia` → `panitia` | **RESTRICT** |
| `akun` | `akun_id` | `peserta_id` → `peserta` | **CASCADE** |
| `akun` | | `panitia_id` → `panitia` | **CASCADE** |

---

## 3. ERD — Entity Relationship Diagram (Mermaid)

Versi ini memuat atribut, tipe, dan penanda kunci: `PK` = primary key, `FK` = foreign key, `UK` = unique key.

```mermaid
erDiagram
  PESERTA {
    integer id_peserta PK
    varchar nama_peserta
    varchar asal_sekolah
    varchar email UK
    varchar no_telepon
    varchar username_tlx UK
    timestamptz tanggal_daftar
  }

  TAHAP_LOMBA {
    integer id_tahap PK
    varchar nama_tahap UK
    varchar mode_pelaksanaan
    numeric biaya_pendaftaran
    integer kuota_lolos
    date tanggal_mulai
    date tanggal_selesai
  }

  PANITIA {
    integer id_panitia PK
    varchar nama_panitia
    varchar divisi
    varchar jabatan
    varchar kontak UK
  }

  PENDAFTARAN {
    integer id_pendaftaran PK
    integer id_peserta FK
    integer id_tahap FK
    timestamptz tanggal_registrasi
    varchar status_pendaftaran
  }

  PEMBAYARAN {
    integer id_pembayaran PK
    integer id_pendaftaran FK
    integer id_panitia FK
    numeric jumlah_bayar
    varchar metode_pembayaran
    timestamptz tanggal_bayar
    varchar status_verifikasi
  }

  HASIL {
    integer id_hasil PK
    integer id_pendaftaran FK
    integer id_panitia FK
    numeric skor
    timestamptz waktu_input
  }

  AKUN {
    integer akun_id PK
    varchar login_key
    varchar password_hash
    integer peserta_id FK
    integer panitia_id FK
    boolean is_active
    timestamptz last_login
    timestamptz created_at
  }

  PESERTA ||--o{ PENDAFTARAN : "mendaftar"
  TAHAP_LOMBA ||--o{ PENDAFTARAN : "diikuti"
  PENDAFTARAN ||--o{ PEMBAYARAN : "ditagih"
  PENDAFTARAN ||--o| HASIL : "dinilai"
  PANITIA |o--o{ PEMBAYARAN : "memverifikasi"
  PANITIA ||--o{ HASIL : "menginput"
  PESERTA ||--o| AKUN : "memiliki akun"
  PANITIA ||--o| AKUN : "memiliki akun"
```

**Cara baca notasi:** `||--o{` = satu (wajib) ke nol-atau-banyak, `||--o|` = satu ke nol-atau-satu, `|o--o{` = nol-atau-satu ke nol-atau-banyak.

---

## 4. Bonus — DBML untuk dbdiagram.io / dbdocs.io

Tempel langsung ke [dbdiagram.io](https://dbdiagram.io) (panel kiri) untuk mendapat diagram yang bisa di-drag.

```dbml
Table peserta {
  id_peserta     integer      [primary key, increment]
  nama_peserta   varchar(120) [not null]
  asal_sekolah   varchar(120) [not null]
  email          varchar(120) [not null, unique]
  no_telepon     varchar(20)  [not null]
  username_tlx   varchar(30)  [not null, unique, note: 'username TLX (tlx.toki.id)']
  tanggal_daftar timestamptz  [not null, default: `now()`]

  Note: 'Siswa/i SMA peserta perorangan.'
}

Table tahap_lomba {
  id_tahap          integer       [primary key, increment]
  nama_tahap        varchar(60)   [not null, unique]
  mode_pelaksanaan  varchar(10)   [not null, note: 'Online | Offline']
  biaya_pendaftaran numeric(12,2) [not null, note: '>= 0']
  kuota_lolos       integer       [not null, default: 0, note: '>= 0']
  tanggal_mulai     date          [not null]
  tanggal_selesai   date          [not null, note: '>= tanggal_mulai']

  Note: 'Babak lomba; tarif per peserta.'
}

Table panitia {
  id_panitia   integer      [primary key, increment]
  nama_panitia varchar(120) [not null]
  divisi       varchar(60)  [not null]
  jabatan      varchar(60)  [not null]
  kontak       varchar(120) [not null, unique]

  Note: 'Pengelola lomba.'
}

Table pendaftaran {
  id_pendaftaran     integer     [primary key, increment]
  id_peserta         integer     [not null]
  id_tahap           integer     [not null]
  tanggal_registrasi timestamptz [not null, default: `now()`]
  status_pendaftaran varchar(30) [not null, default: 'Menunggu Pembayaran']

  Indexes {
    (id_peserta, id_tahap) [unique, name: 'pendaftaran_unik']
    id_tahap [name: 'pendaftaran_tahap_idx']
  }

  Note: 'M:N PESERTA x TAHAP_LOMBA. Status: Menunggu Pembayaran | Terdaftar | Ditolak.'
}

Table pembayaran {
  id_pembayaran     integer       [primary key, increment]
  id_pendaftaran    integer       [not null]
  id_panitia        integer       [null]
  jumlah_bayar      numeric(12,2) [not null, note: '> 0']
  metode_pembayaran varchar(20)   [not null, note: 'transfer | e-wallet | virtual-account']
  tanggal_bayar     timestamptz   [not null, default: `now()`]
  status_verifikasi varchar(10)   [not null, default: 'Pending', note: 'Pending | Lunas | Ditolak']

  Indexes {
    id_pendaftaran [name: 'pembayaran_pendaftaran_idx']
    status_verifikasi [name: 'pembayaran_status_idx']
  }

  Note: 'Tagihan per pendaftaran.'
}

Table hasil {
  id_hasil       integer      [primary key, increment]
  id_pendaftaran integer      [not null, unique]
  id_panitia     integer      [not null]
  skor           numeric(5,2) [not null, note: '0..100']
  waktu_input    timestamptz  [not null, default: `now()`]

  Note: 'Skor per pendaftaran. Peringkat tidak disimpan; dihitung v_klasemen.'
}

Table akun {
  akun_id       integer      [primary key, increment]
  login_key     varchar(120) [not null]
  password_hash varchar(255) [not null]
  peserta_id    integer      [null, unique]
  panitia_id    integer      [null, unique]
  is_active     boolean      [not null, default: true]
  last_login    timestamptz  [null]
  created_at    timestamptz  [not null, default: `now()`]

  Note: 'Tepat satu dari peserta_id / panitia_id terisi.'
}

Ref: pendaftaran.id_peserta  > peserta.id_peserta
Ref: pendaftaran.id_tahap    > tahap_lomba.id_tahap
Ref: pembayaran.id_pendaftaran > pendaftaran.id_pendaftaran
Ref: pembayaran.id_panitia     > panitia.id_panitia
Ref: hasil.id_pendaftaran      > pendaftaran.id_pendaftaran
Ref: hasil.id_panitia          > panitia.id_panitia
Ref: akun.peserta_id           > peserta.id_peserta
Ref: akun.panitia_id           > panitia.id_panitia
```

---

## 5. Cara memakai per tool

| Tool | Tempel bagian | Hasil |
|---|---|---|
| **dbdiagram.io / dbdocs.io** | §4 (DBML) | ERD interaktif, bisa ekspor PNG/PDF |
| **drawSQL** | §2.1 (SQL) → Import → PostgreSQL | diagram fisik |
| **Vertabelo / MySQL Workbench** | §2.1 (SQL) → Reverse Engineer | PDM dengan tipe data |
| **pgAdmin 4** | jalankan §2.1 di DB kosong → klik kanan schema → *ERD for Database* | ERD dari katalog |
| **Mermaid Live Editor (mermaid.live)** | §1.1 (CDM) atau §3 (ERD) | diagram teks, cocok untuk lampiran laporan |
| **Supabase Studio** | SQL Editor pada project terpisah | model utuh di cloud |

Catatan: sebagian tool hanya mengenali `CREATE TABLE` dan `ALTER TABLE`, sehingga `CREATE INDEX`, `COMMENT ON`, dan `CHECK` boleh dihapus lebih dulu bila diagram jadi berantakan.

---

## 6. Bahan narasi untuk laporan

- **Jumlah tabel:** 7 (6 entitas domain + 1 tabel pendukung `akun`).
- **Jumlah relasi:** 8 foreign key.
- **Bentuk normalize:** 1NF (semua kolom atomik, `username_tlx` tidak dipecah), 2NF (tidak ada ketergantungan parsial karena seluruh tabel ber-PK tunggal), 3NF (tidak ada ketergantungan transitif; `peringkat`, `total_bayar`, `sisa_kuota` tidak disimpan).
- **Atribut turunan tidak disimpan:** `peringkat` (dihitung `DENSE_RANK()`), `total_bayar` dan `sisa_kuota` (dihitung di view).
- **Integritas domain:** 12 `CHECK`, 8 `UNIQUE`, 7 `PRIMARY KEY`.
- **Integritas referensial:** CASCADE pada anak dari PENDAFTARAN, RESTRICT pada `tahap_lomba` dan `panitia` (penanggung jawab skor), SET NULL pada verifikator pembayaran.

> Jika yang diminta adalah **CDM tanpa atribut** untuk lampiran, cukup pakai §1.1. Jika yang diminta **ERD lengkap**, pakai §3. Keduanya memakai entitas dan relasi yang sama, jadi tidak akan bertentangan dengan BAB 3 laporan.
