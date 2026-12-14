-- Final-project schema: 6 domain entities for a profit-oriented solo
-- Competitive Programming event with two stages (Penyisihan Online and
-- Final Offline), plus the `akun` authentication support table.
-- PostgreSQL 15+ (Supabase compatible).

begin;

-- ---------------------------------------------------------------------------
-- 1. PESERTA
-- ---------------------------------------------------------------------------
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
comment on table peserta is 'Siswa/i SMA yang mendaftar sebagai peserta perorangan.';
comment on column peserta.username_tlx is 'Username akun TLX (tlx.toki.id); lomba dikerjakan di TLX sehingga satu username hanya boleh dipakai satu peserta.';

-- ---------------------------------------------------------------------------
-- 2. TAHAP_LOMBA
-- ---------------------------------------------------------------------------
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
comment on table tahap_lomba is 'Babak lomba; biaya_pendaftaran adalah tarif per peserta pada tahap tersebut.';

-- ---------------------------------------------------------------------------
-- 3. PANITIA
-- ---------------------------------------------------------------------------
create table panitia (
  id_panitia   integer generated always as identity primary key,
  nama_panitia varchar(120) not null,
  divisi       varchar(60)  not null,
  jabatan      varchar(60)  not null,
  kontak       varchar(120) not null,
  constraint panitia_kontak_uq unique (kontak)
);
comment on table panitia is 'Pengelola lomba: verifikasi pembayaran dan input hasil.';

-- ---------------------------------------------------------------------------
-- 4. PENDAFTARAN  (many-to-many PESERTA x TAHAP_LOMBA)
-- ---------------------------------------------------------------------------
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
comment on table pendaftaran is 'Satu baris = satu peserta pada satu tahap; mencegah pendaftaran ganda lewat UNIQUE.';

-- ---------------------------------------------------------------------------
-- 5. PEMBAYARAN
-- ---------------------------------------------------------------------------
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
comment on table pembayaran is 'Tagihan per pendaftaran; diverifikasi panitia dan menjadi syarat input hasil.';

-- ---------------------------------------------------------------------------
-- 6. HASIL  (one-to-one dengan PENDAFTARAN)
-- ---------------------------------------------------------------------------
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
comment on table hasil is 'Skor per pendaftaran. Peringkat TIDAK disimpan (3NF); dihitung oleh v_klasemen.';

-- ---------------------------------------------------------------------------
-- 7. AKUN (support table for authentication; not one of the 6 entities)
-- ---------------------------------------------------------------------------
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
comment on table akun is 'Kredensial login; tepat satu dari peserta_id / panitia_id terisi.';

-- ---------------------------------------------------------------------------
-- RLS: the browser never talks to PostgREST; only the Next.js server uses SQL.
--
-- `anon` and `authenticated` are Supabase-managed roles. On a plain PostgreSQL
-- instance they do not exist, so the revoke is skipped rather than aborting the
-- whole migration. Behaviour on Supabase is unchanged.
-- ---------------------------------------------------------------------------
alter table peserta      enable row level security;
alter table tahap_lomba  enable row level security;
alter table panitia      enable row level security;
alter table pendaftaran  enable row level security;
alter table pembayaran   enable row level security;
alter table hasil        enable row level security;
alter table akun         enable row level security;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon')
     and exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on all tables    in schema public from anon, authenticated;
    revoke all on all sequences in schema public from anon, authenticated;
  else
    raise notice 'Supabase roles anon/authenticated absent; skipping REVOKE.';
  end if;
end
$$;

commit;
