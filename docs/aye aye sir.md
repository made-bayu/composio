# Kumpulan Data untuk Laporan Akhir — Composio

Dokumen ini berisi bahan mentah untuk penulisan laporan: isi berkas sumber, inventaris fitur pencarian/filter, keluaran query langsung dari PostgreSQL, dan hasil uji constraint/trigger/transaksi.

**Lingkungan pengambilan data**

| Item | Nilai |
|---|---|
| Tanggal | 14 Desember 2026 |
| Basis data | PostgreSQL 17.12 (kontainer Docker `composio-local`, port 55432) |
| Basis data hosted | Supabase, region `ap-southeast-2` |
| Aplikasi | Next.js 16 App Router, React 19 |
| Sumber skema | `supabase/migrations/*.sql` |

**Cara reproduksi**

```powershell
docker start composio-local
docker exec -i composio-local psql -U postgres -d postgres -X -f .backup/uji-final.sql
```

Seluruh uji constraint dijalankan di dalam satu transaksi `BEGIN ... ROLLBACK` dengan `SAVEPOINT` per skenario, sehingga tidak ada satu baris pun yang tersisa di basis data.

---

## 1. Isi Berkas Sumber

### 1.1 `supabase/migrations/20261212000200_spec_schema.sql` — definisi tabel, constraint, index

```sql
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
```

### 1.2 `supabase/migrations/20261212000300_spec_views.sql` — tiga view turunan

```sql
-- Derived data used by the website and the report.
-- Peringkat is computed, never stored, so the schema stays in 3NF.

begin;

-- ---------------------------------------------------------------------------
-- Klasemen per tahap. DENSE_RANK keeps ties on the same rank and leaves no
-- gaps, so "top N" (kuota_lolos) is stable when scores are equal.
-- ---------------------------------------------------------------------------
create or replace view v_klasemen as
select
  h.id_hasil,
  h.id_pendaftaran,
  pd.id_tahap,
  tl.nama_tahap,
  pd.id_peserta,
  ps.nama_peserta,
  ps.asal_sekolah,
  ps.username_tlx,
  h.skor,
  h.waktu_input,
  dense_rank() over (
    partition by pd.id_tahap
    order by h.skor desc, h.waktu_input asc
  ) as peringkat
from hasil h
join pendaftaran pd on pd.id_pendaftaran = h.id_pendaftaran
join peserta ps     on ps.id_peserta     = pd.id_peserta
join tahap_lomba tl on tl.id_tahap       = pd.id_tahap;

comment on view v_klasemen is 'Klasemen dinamis per tahap memakai DENSE_RANK(); peringkat tidak disimpan di tabel.';

-- ---------------------------------------------------------------------------
-- Laporan keuangan per tahap: omzet hanya menghitung pembayaran Lunas.
-- ---------------------------------------------------------------------------
create or replace view v_laporan_keuangan as
select
  tl.id_tahap,
  tl.nama_tahap,
  tl.biaya_pendaftaran,
  count(distinct pd.id_pendaftaran) as jumlah_pendaftar,
  count(p.id_pembayaran) filter (where p.status_verifikasi = 'Lunas')   as pembayaran_lunas,
  count(p.id_pembayaran) filter (where p.status_verifikasi = 'Pending') as pembayaran_pending,
  count(p.id_pembayaran) filter (where p.status_verifikasi = 'Ditolak') as pembayaran_ditolak,
  coalesce(sum(p.jumlah_bayar) filter (where p.status_verifikasi = 'Lunas'), 0) as omzet_lunas,
  coalesce(sum(p.jumlah_bayar) filter (where p.status_verifikasi in ('Pending', 'Lunas')), 0) as potensi_omzet,
  coalesce(
    round(avg(p.jumlah_bayar) filter (where p.status_verifikasi = 'Lunas'), 2),
    0
  ) as rata_bayar_lunas
from tahap_lomba tl
left join pendaftaran pd on pd.id_tahap = tl.id_tahap
left join pembayaran  p  on p.id_pendaftaran = pd.id_pendaftaran
group by tl.id_tahap, tl.nama_tahap, tl.biaya_pendaftaran
order by tl.id_tahap;

comment on view v_laporan_keuangan is 'Rekap omzet dan status pembayaran per tahap untuk laporan panitia.';

-- ---------------------------------------------------------------------------
-- Ringkasan tahap untuk carousel Beranda.
-- ---------------------------------------------------------------------------
create or replace view v_tahap_ringkas as
select
  tl.id_tahap,
  tl.nama_tahap,
  tl.mode_pelaksanaan,
  tl.biaya_pendaftaran,
  tl.kuota_lolos,
  tl.tanggal_mulai,
  tl.tanggal_selesai,
  count(pd.id_pendaftaran) as jumlah_pendaftar,
  count(pd.id_pendaftaran) filter (where pd.status_pendaftaran = 'Terdaftar') as jumlah_terdaftar
from tahap_lomba tl
left join pendaftaran pd on pd.id_tahap = tl.id_tahap
group by
  tl.id_tahap, tl.nama_tahap, tl.mode_pelaksanaan, tl.biaya_pendaftaran,
  tl.kuota_lolos, tl.tanggal_mulai, tl.tanggal_selesai
order by tl.tanggal_mulai;

comment on view v_tahap_ringkas is 'Jumlah pendaftar per tahap untuk kartu publik.';

commit;
```

### 1.3 `supabase/migrations/20261212000400_spec_routines.sql` — function, procedure, trigger

```sql
-- Functions, stored procedures, and triggers that implement the business rules.

begin;

-- ---------------------------------------------------------------------------
-- FUNCTION: is a registration fully paid?
-- ---------------------------------------------------------------------------
create or replace function fn_status_lunas(p_id_pendaftaran integer)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
      from pembayaran
     where id_pendaftaran = p_id_pendaftaran
       and status_verifikasi = 'Lunas'
  );
$$;
comment on function fn_status_lunas(integer) is 'TRUE bila pendaftaran memiliki pembayaran berstatus Lunas.';

-- ---------------------------------------------------------------------------
-- FUNCTION: verified revenue of one stage.
-- ---------------------------------------------------------------------------
create or replace function fn_total_pendapatan_tahap(p_id_tahap integer)
returns numeric
language sql
stable
as $$
  select coalesce(sum(p.jumlah_bayar), 0)
    from pembayaran p
    join pendaftaran pd on pd.id_pendaftaran = p.id_pendaftaran
   where pd.id_tahap = p_id_tahap
     and p.status_verifikasi = 'Lunas';
$$;
comment on function fn_total_pendapatan_tahap(integer) is 'Omzet terverifikasi (Lunas) untuk satu tahap.';

-- ---------------------------------------------------------------------------
-- TRIGGER: payment status drives registration status.
--   Lunas   -> Terdaftar
--   Ditolak -> Ditolak
--   Pending -> Menunggu Pembayaran
-- ---------------------------------------------------------------------------
create or replace function fn_pembayaran_sinkron_status()
returns trigger
language plpgsql
as $$
declare
  v_baru varchar(30);
begin
  v_baru := case new.status_verifikasi
              when 'Lunas'   then 'Terdaftar'
              when 'Ditolak' then 'Ditolak'
              else 'Menunggu Pembayaran'
            end;

  update pendaftaran
     set status_pendaftaran = v_baru
   where id_pendaftaran = new.id_pendaftaran
     and status_pendaftaran is distinct from v_baru;

  return new;
end;
$$;

create trigger trg_pembayaran_sinkron_status
after insert or update of status_verifikasi on pembayaran
for each row execute function fn_pembayaran_sinkron_status();

-- ---------------------------------------------------------------------------
-- TRIGGER: a score may only be entered for a paid, registered participant.
-- ---------------------------------------------------------------------------
create or replace function fn_hasil_validasi()
returns trigger
language plpgsql
as $$
declare
  v_status varchar(30);
begin
  if not fn_status_lunas(new.id_pendaftaran) then
    raise exception 'Skor hanya dapat diinput setelah pembayaran Lunas (pendaftaran %)',
      new.id_pendaftaran;
  end if;

  select status_pendaftaran
    into v_status
    from pendaftaran
   where id_pendaftaran = new.id_pendaftaran;

  if v_status is distinct from 'Terdaftar' then
    raise exception 'Pendaftaran % belum berstatus Terdaftar (status: %)',
      new.id_pendaftaran, v_status;
  end if;

  return new;
end;
$$;

create trigger trg_hasil_validasi
before insert or update on hasil
for each row execute function fn_hasil_validasi();

-- ---------------------------------------------------------------------------
-- PROCEDURE: register a participant for a stage (creates a pending payment).
-- Raises on duplicate, closed registration, or failure to qualify.
-- ---------------------------------------------------------------------------
create or replace procedure sp_daftar_tahap(
  p_id_peserta integer,
  p_id_tahap   integer,
  out o_id_pendaftaran integer
)
language plpgsql
as $$
declare
  v_tahap   tahap_lomba%rowtype;
  v_prev    tahap_lomba%rowtype;
  v_rank    integer;
begin
  if not exists (select 1 from peserta where id_peserta = p_id_peserta) then
    raise exception 'Peserta % tidak ditemukan', p_id_peserta;
  end if;

  select * into v_tahap from tahap_lomba where id_tahap = p_id_tahap;
  if not found then
    raise exception 'Tahap % tidak ditemukan', p_id_tahap;
  end if;

  if exists (
    select 1 from pendaftaran
     where id_peserta = p_id_peserta and id_tahap = p_id_tahap
  ) then
    raise exception 'Peserta sudah terdaftar pada tahap %', v_tahap.nama_tahap;
  end if;

  if current_date > v_tahap.tanggal_mulai then
    raise exception 'Pendaftaran tahap % ditutup (mulai %)',
      v_tahap.nama_tahap, v_tahap.tanggal_mulai;
  end if;

  -- Qualification check for any stage that follows an earlier one.
  select * into v_prev
    from tahap_lomba
   where tanggal_mulai < v_tahap.tanggal_mulai
   order by tanggal_mulai desc
   limit 1;

  if found then
    select k.peringkat into v_rank
      from v_klasemen k
     where k.id_peserta = p_id_peserta
       and k.id_tahap = v_prev.id_tahap
     limit 1;

    if v_rank is null then
      raise exception 'Belum ada hasil pada tahap % sehingga belum dapat mendaftar %',
        v_prev.nama_tahap, v_tahap.nama_tahap;
    end if;
    if v_rank > v_prev.kuota_lolos then
      raise exception 'Peringkat % pada % di luar kuota lolos (%)',
        v_rank, v_prev.nama_tahap, v_prev.kuota_lolos;
    end if;
  end if;

  insert into pendaftaran (id_peserta, id_tahap, status_pendaftaran)
  values (p_id_peserta, p_id_tahap, 'Menunggu Pembayaran')
  returning id_pendaftaran into o_id_pendaftaran;

  insert into pembayaran (id_pendaftaran, jumlah_bayar, metode_pembayaran)
  values (o_id_pendaftaran, v_tahap.biaya_pendaftaran, 'transfer');
end;
$$;
comment on procedure sp_daftar_tahap(integer, integer) is 'Pendaftaran peserta + tagihan Pending; memvalidasi duplikat, tanggal, dan kelolosan.';

-- ---------------------------------------------------------------------------
-- PROCEDURE: verify or reject a payment (the trigger syncs the registration).
-- ---------------------------------------------------------------------------
create or replace procedure sp_verifikasi_pembayaran(
  p_id_pembayaran integer,
  p_id_panitia    integer,
  p_status        varchar
)
language plpgsql
as $$
begin
  if p_status not in ('Pending', 'Lunas', 'Ditolak') then
    raise exception 'Status verifikasi % tidak valid', p_status;
  end if;

  if not exists (select 1 from panitia where id_panitia = p_id_panitia) then
    raise exception 'Panitia % tidak ditemukan', p_id_panitia;
  end if;

  update pembayaran
     set status_verifikasi = p_status,
         id_panitia = p_id_panitia
   where id_pembayaran = p_id_pembayaran;

  if not found then
    raise exception 'Pembayaran % tidak ditemukan', p_id_pembayaran;
  end if;
end;
$$;
comment on procedure sp_verifikasi_pembayaran(integer, integer, varchar) is 'Verifikasi pembayaran; trigger memperbarui status pendaftaran.';

commit;
```

### 1.4 `supabase/migrations/20261212000500_spec_seed.sql` — data contoh

```sql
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
```

### 1.5 `supabase/migrations/20261213000100_add_username_tlx.sql` — migrasi aditif `username_tlx`

```sql
begin;

alter table peserta add column if not exists username_tlx varchar(30);

-- Backfill deterministically from e-mail local part, keeping it unique.
update peserta
   set username_tlx = lower(regexp_replace(split_part(email, '@', 1), '[^a-z0-9._]', '_', 'g'))
 where username_tlx is null;

update peserta p
   set username_tlx = left(p.username_tlx, 26) || '_' || p.id_peserta
 where exists (
   select 1 from peserta q
    where q.username_tlx = p.username_tlx and q.id_peserta <> p.id_peserta
 );

alter table peserta alter column username_tlx set not null;
alter table peserta drop constraint if exists peserta_tlx_uq;
alter table peserta  add constraint peserta_tlx_uq unique (username_tlx);
alter table peserta drop constraint if exists peserta_tlx_format;
alter table peserta  add constraint peserta_tlx_format
  check (username_tlx ~ '^[a-z0-9][a-z0-9._]{2,29}$');

comment on column peserta.username_tlx is 'Username akun TLX (tlx.toki.id); lomba dikerjakan di TLX sehingga satu username hanya boleh dipakai satu peserta.';

-- Match the local seed values for the demo accounts.
update peserta set username_tlx = v.tlx
  from (values
    (1,  'anindya_pr'),
    (2,  'bagas.prakoso'),
    (3,  'citra_mhr'),
    (4,  'dimassptr'),
    (5,  'elina.kusuma'),
    (6,  'fajar.rmd'),
    (7,  'gita_lrs'),
    (8,  'haryawbw'),
    (9,  'intan.permata'),
    (10, 'jokosantoso')
  ) as v(id, tlx)
 where peserta.id_peserta = v.id;

drop view if exists v_klasemen cascade;

create or replace view v_klasemen as
select
  h.id_hasil,
  h.id_pendaftaran,
  pd.id_tahap,
  tl.nama_tahap,
  pd.id_peserta,
  ps.nama_peserta,
  ps.asal_sekolah,
  ps.username_tlx,
  h.skor,
  h.waktu_input,
  dense_rank() over (
    partition by pd.id_tahap
    order by h.skor desc, h.waktu_input asc
  ) as peringkat
from hasil h
join pendaftaran pd on pd.id_pendaftaran = h.id_pendaftaran
join peserta ps     on ps.id_peserta     = pd.id_peserta
join tahap_lomba tl on tl.id_tahap       = pd.id_tahap;

commit;
```

### 1.6 `lib/queries/public.ts` — query halaman publik

```ts
import { query, queryOne } from "@/lib/db";

export type TahapPublik = {
  id_tahap: number;
  nama_tahap: string;
  mode_pelaksanaan: "Online" | "Offline";
  biaya_pendaftaran: string;
  kuota_lolos: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jumlah_pendaftar: number;
  jumlah_terdaftar: number;
};

export type StatistikBeranda = {
  jumlah_peserta: number;
  jumlah_sekolah: number;
  jumlah_finalis: number;
};

export const GAMBAR_TAHAP = "/cabang/competitive-programming-3.webp";

export async function getTahapPublik(): Promise<TahapPublik[]> {
  return query<TahapPublik>(
    `select id_tahap, nama_tahap, mode_pelaksanaan,
            biaya_pendaftaran::text, kuota_lolos,
            tanggal_mulai::text, tanggal_selesai::text,
            jumlah_pendaftar::int, jumlah_terdaftar::int
       from v_tahap_ringkas
      order by tanggal_mulai`,
  );
}

/**
 * Public-facing figures only. Revenue stays in the panitia dashboard.
 */
export async function getStatistikBeranda(): Promise<StatistikBeranda> {
  const row = await queryOne<StatistikBeranda>(
    `select (select count(*)::int from peserta) as jumlah_peserta,
            (select count(distinct asal_sekolah)::int from peserta) as jumlah_sekolah,
            (select count(pd.id_pendaftaran)::int
               from pendaftaran pd
               join tahap_lomba tl on tl.id_tahap = pd.id_tahap
              where tl.mode_pelaksanaan = 'Offline'
                and pd.status_pendaftaran = 'Terdaftar') as jumlah_finalis`,
  );
  return row ?? { jumlah_peserta: 0, jumlah_sekolah: 0, jumlah_finalis: 0 };
}
```

### 1.7 `lib/queries/peserta.ts` — query dasbor peserta

```ts
import { getPool, query, queryOne } from "@/lib/db";

export type ProfilPeserta = {
  id_peserta: number;
  nama_peserta: string;
  asal_sekolah: string;
  email: string;
  no_telepon: string;
  username_tlx: string;
  tanggal_daftar: string;
};

export type PendaftaranPeserta = {
  id_pendaftaran: number;
  id_tahap: number;
  nama_tahap: string;
  mode_pelaksanaan: "Online" | "Offline";
  biaya_pendaftaran: string;
  kuota_lolos: number;
  tanggal_mulai: string;
  tanggal_registrasi: string;
  status_pendaftaran: "Menunggu Pembayaran" | "Terdaftar" | "Ditolak";
  id_pembayaran: number | null;
  status_verifikasi: "Pending" | "Lunas" | "Ditolak" | null;
  metode_pembayaran: string | null;
  jumlah_bayar: string | null;
  skor: string | null;
  peringkat: number | null;
};

export type TahapPilihan = {
  id_tahap: number;
  nama_tahap: string;
  mode_pelaksanaan: "Online" | "Offline";
  biaya_pendaftaran: string;
  kuota_lolos: number;
  tanggal_mulai: string;
  sudah_terdaftar: boolean;
  dibuka: boolean;
  memenuhi_syarat: boolean;
  peringkat_sebelumnya: number | null;
};

export type RingkasanPeserta = {
  jumlah_pendaftaran: number;
  jumlah_lunas: number;
  total_dibayar: string;
  skor_terbaik: string | null;
};

export async function getProfilPeserta(idPeserta: number): Promise<ProfilPeserta | null> {
  return queryOne<ProfilPeserta>(
    `select id_peserta, nama_peserta, asal_sekolah, email, no_telepon, username_tlx,
            tanggal_daftar::text
       from peserta
      where id_peserta = $1`,
    [idPeserta],
  );
}

export async function getPendaftaranPeserta(idPeserta: number): Promise<PendaftaranPeserta[]> {
  return query<PendaftaranPeserta>(
    `select pd.id_pendaftaran,
            tl.id_tahap, tl.nama_tahap, tl.mode_pelaksanaan,
            tl.biaya_pendaftaran::text, tl.kuota_lolos,
            tl.tanggal_mulai::text, pd.tanggal_registrasi::text,
            pd.status_pendaftaran,
            p.id_pembayaran, p.status_verifikasi, p.metode_pembayaran,
            p.jumlah_bayar::text,
            h.skor::text,
            k.peringkat::int
       from pendaftaran pd
       join tahap_lomba tl on tl.id_tahap = pd.id_tahap
       left join lateral (
         select id_pembayaran, status_verifikasi, metode_pembayaran, jumlah_bayar
           from pembayaran
          where id_pendaftaran = pd.id_pendaftaran
          order by id_pembayaran desc
          limit 1
       ) p on true
       left join hasil h on h.id_pendaftaran = pd.id_pendaftaran
       left join v_klasemen k on k.id_pendaftaran = pd.id_pendaftaran
      where pd.id_peserta = $1
      order by tl.tanggal_mulai`,
    [idPeserta],
  );
}

export async function getRingkasanPeserta(idPeserta: number): Promise<RingkasanPeserta> {
  const row = await queryOne<RingkasanPeserta>(
    `select count(pd.id_pendaftaran)::int as jumlah_pendaftaran,
            count(p.id_pembayaran) filter (where p.status_verifikasi = 'Lunas')::int as jumlah_lunas,
            coalesce(sum(p.jumlah_bayar) filter (where p.status_verifikasi = 'Lunas'), 0)::text as total_dibayar,
            (select max(skor)::text from hasil h
               join pendaftaran d on d.id_pendaftaran = h.id_pendaftaran
              where d.id_peserta = $1) as skor_terbaik
       from pendaftaran pd
       left join lateral (
         select id_pembayaran, status_verifikasi, jumlah_bayar
           from pembayaran
          where id_pendaftaran = pd.id_pendaftaran
          order by id_pembayaran desc
          limit 1
       ) p on true
      where pd.id_peserta = $1`,
    [idPeserta],
  );
  return row ?? { jumlah_pendaftaran: 0, jumlah_lunas: 0, total_dibayar: "0", skor_terbaik: null };
}

/**
 * All stages annotated for the registration form: whether the participant is
 * already registered, whether the window is open, and whether the result in
 * the previous stage is inside that stage's kuota_lolos.
 */
export async function getTahapPilihan(idPeserta: number): Promise<TahapPilihan[]> {
  const tahap = await query<{
    id_tahap: number;
    nama_tahap: string;
    mode_pelaksanaan: "Online" | "Offline";
    biaya_pendaftaran: string;
    kuota_lolos: number;
    tanggal_mulai: string;
    tanggal_selesai: string;
  }>(
    `select id_tahap, nama_tahap, mode_pelaksanaan, biaya_pendaftaran::text,
            kuota_lolos, tanggal_mulai::text, tanggal_selesai::text
       from tahap_lomba
      order by tanggal_mulai`,
  );

  const terdaftar = new Set(
    (
      await query<{ id_tahap: number }>(
        `select id_tahap from pendaftaran where id_peserta = $1`,
        [idPeserta],
      )
    ).map((r) => r.id_tahap),
  );

  const peringkat = new Map(
    (
      await query<{ id_tahap: number; peringkat: number }>(
        `select id_tahap, peringkat::int from v_klasemen where id_peserta = $1`,
        [idPeserta],
      )
    ).map((r) => [r.id_tahap, r.peringkat]),
  );

  const today = new Date().toISOString().slice(0, 10);

  return tahap.map((t, i) => {
    const prev = tahap[i - 1];
    const rank = prev ? (peringkat.get(prev.id_tahap) ?? null) : null;
    return {
      id_tahap: t.id_tahap,
      nama_tahap: t.nama_tahap,
      mode_pelaksanaan: t.mode_pelaksanaan,
      biaya_pendaftaran: t.biaya_pendaftaran,
      kuota_lolos: t.kuota_lolos,
      tanggal_mulai: t.tanggal_mulai,
      sudah_terdaftar: terdaftar.has(t.id_tahap),
      dibuka: today <= t.tanggal_mulai,
      memenuhi_syarat: prev ? rank !== null && rank <= prev.kuota_lolos : true,
      peringkat_sebelumnya: rank,
    };
  });
}

export async function getPendaftaran(
  idPendaftaran: number,
  idPeserta: number,
): Promise<PendaftaranPeserta | null> {
  const rows = await getPendaftaranPeserta(idPeserta);
  return rows.find((r) => r.id_pendaftaran === idPendaftaran) ?? null;
}

/** Calls sp_daftar_tahap; the procedure validates duplicates, date, and qualification. */
export async function daftarTahap(idPeserta: number, idTahap: number): Promise<number | null> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const res = await client.query<{ o_id_pendaftaran: number }>(
      "call sp_daftar_tahap($1, $2, null)",
      [idPeserta, idTahap],
    );
    await client.query("commit");
    return res.rows[0]?.o_id_pendaftaran ?? null;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

/** Updates the method on the pending payment that belongs to this participant. */
export async function simpanMetodePembayaran(
  idPendaftaran: number,
  idPeserta: number,
  metode: string,
): Promise<number | null> {
  const row = await queryOne<{ id_pembayaran: number }>(
    `update pembayaran p
        set metode_pembayaran = $3,
            tanggal_bayar = now()
       from pendaftaran pd
      where p.id_pendaftaran = pd.id_pendaftaran
        and pd.id_pendaftaran = $1
        and pd.id_peserta = $2
        and p.status_verifikasi = 'Pending'
      returning p.id_pembayaran`,
    [idPendaftaran, idPeserta, metode],
  );
  return row?.id_pembayaran ?? null;
}
```

### 1.8 `lib/queries/panitia.ts` — query dasbor panitia

```ts
import { getPool, query, queryOne } from "@/lib/db";

export type RingkasanPanitia = {
  jumlah_peserta: number;
  jumlah_pendaftaran: number;
  menunggu_verifikasi: number;
  omzet_lunas: string;
  pending_nominal: string;
};

export type PendaftaranRow = {
  id_pendaftaran: number;
  id_peserta: number;
  nama_peserta: string;
  asal_sekolah: string;
  id_tahap: number;
  nama_tahap: string;
  tanggal_registrasi: string;
  status_pendaftaran: string;
  status_verifikasi: string | null;
  metode_pembayaran: string | null;
  jumlah_bayar: string | null;
  skor: string | null;
  peringkat: number | null;
};

export type PembayaranRow = {
  id_pembayaran: number;
  id_pendaftaran: number;
  nama_peserta: string;
  nama_tahap: string;
  jumlah_bayar: string;
  metode_pembayaran: string;
  tanggal_bayar: string;
  status_verifikasi: "Pending" | "Lunas" | "Ditolak";
  verifikator: string | null;
};

export type PesertaRow = {
  id_peserta: number;
  nama_peserta: string;
  asal_sekolah: string;
  email: string;
  no_telepon: string;
  username_tlx: string;
  tanggal_daftar: string;
  jumlah_pendaftaran: number;
  total_lunas: string;
  login_key: string | null;
};

export type TahapRow = {
  id_tahap: number;
  nama_tahap: string;
  mode_pelaksanaan: "Online" | "Offline";
  biaya_pendaftaran: string;
  kuota_lolos: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jumlah_pendaftar: number;
  jumlah_terdaftar: number;
};

export type LaporanRow = {
  id_tahap: number;
  nama_tahap: string;
  biaya_pendaftaran: string;
  jumlah_pendaftar: number;
  pembayaran_lunas: number;
  pembayaran_pending: number;
  pembayaran_ditolak: number;
  omzet_lunas: string;
  potensi_omzet: string;
  rata_bayar_lunas: string;
};

export type KlasemenRow = {
  id_tahap: number;
  nama_tahap: string;
  id_peserta: number;
  nama_peserta: string;
  asal_sekolah: string;
  username_tlx: string;
  skor: string;
  peringkat: number;
};

export async function getRingkasanPanitia(): Promise<RingkasanPanitia> {
  const row = await queryOne<RingkasanPanitia>(
    `select (select count(*)::int from peserta) as jumlah_peserta,
            (select count(*)::int from pendaftaran) as jumlah_pendaftaran,
            (select count(*)::int from pembayaran where status_verifikasi = 'Pending') as menunggu_verifikasi,
            coalesce((select sum(jumlah_bayar) from pembayaran where status_verifikasi = 'Lunas'), 0)::text as omzet_lunas,
            coalesce((select sum(jumlah_bayar) from pembayaran where status_verifikasi = 'Pending'), 0)::text as pending_nominal`,
  );
  return (
    row ?? {
      jumlah_peserta: 0,
      jumlah_pendaftaran: 0,
      menunggu_verifikasi: 0,
      omzet_lunas: "0",
      pending_nominal: "0",
    }
  );
}

export async function listPendaftaran(filter?: {
  idTahap?: number;
  status?: string;
}): Promise<PendaftaranRow[]> {
  const params: unknown[] = [];
  const where: string[] = [];
  if (filter?.idTahap) {
    params.push(filter.idTahap);
    where.push(`pd.id_tahap = $${params.length}`);
  }
  if (filter?.status) {
    params.push(filter.status);
    where.push(`pd.status_pendaftaran = $${params.length}`);
  }
  return query<PendaftaranRow>(
    `select pd.id_pendaftaran, pd.id_peserta, ps.nama_peserta, ps.asal_sekolah,
            tl.id_tahap, tl.nama_tahap, pd.tanggal_registrasi::text,
            pd.status_pendaftaran,
            p.status_verifikasi, p.metode_pembayaran, p.jumlah_bayar::text,
            h.skor::text,
            k.peringkat::int
       from pendaftaran pd
       join peserta ps     on ps.id_peserta = pd.id_peserta
       join tahap_lomba tl on tl.id_tahap = pd.id_tahap
       left join lateral (
         select status_verifikasi, metode_pembayaran, jumlah_bayar
           from pembayaran
          where id_pendaftaran = pd.id_pendaftaran
          order by id_pembayaran desc
          limit 1
       ) p on true
       left join hasil h     on h.id_pendaftaran = pd.id_pendaftaran
       left join v_klasemen k on k.id_pendaftaran = pd.id_pendaftaran
      ${where.length ? "where " + where.join(" and ") : ""}
      order by pd.tanggal_registrasi desc`,
    params,
  );
}

export async function listPembayaran(filter?: {
  status?: "Pending" | "Lunas" | "Ditolak";
}): Promise<PembayaranRow[]> {
  const params: unknown[] = [];
  const where: string[] = [];
  if (filter?.status) {
    params.push(filter.status);
    where.push(`p.status_verifikasi = $${params.length}`);
  }
  return query<PembayaranRow>(
    `select p.id_pembayaran, p.id_pendaftaran, ps.nama_peserta, tl.nama_tahap,
            p.jumlah_bayar::text, p.metode_pembayaran, p.tanggal_bayar::text,
            p.status_verifikasi,
            pn.nama_panitia as verifikator
       from pembayaran p
       join pendaftaran pd on pd.id_pendaftaran = p.id_pendaftaran
       join peserta ps     on ps.id_peserta = pd.id_peserta
       join tahap_lomba tl on tl.id_tahap = pd.id_tahap
       left join panitia pn on pn.id_panitia = p.id_panitia
      ${where.length ? "where " + where.join(" and ") : ""}
      order by (p.status_verifikasi = 'Pending') desc, p.tanggal_bayar desc`,
    params,
  );
}

/** Calls sp_verifikasi_pembayaran; the trigger updates the registration status. */
export async function verifikasiPembayaran(
  idPembayaran: number,
  idPanitia: number,
  status: "Pending" | "Lunas" | "Ditolak",
): Promise<void> {
  await query("call sp_verifikasi_pembayaran($1, $2, $3)", [idPembayaran, idPanitia, status]);
}

export async function listPeserta(): Promise<PesertaRow[]> {
  return query<PesertaRow>(
    `select ps.id_peserta, ps.nama_peserta, ps.asal_sekolah, ps.email, ps.no_telepon,
            ps.username_tlx,
            ps.tanggal_daftar::text,
            count(pd.id_pendaftaran)::int as jumlah_pendaftaran,
            coalesce(sum(p.jumlah_bayar) filter (where p.status_verifikasi = 'Lunas'), 0)::text as total_lunas,
            a.login_key
       from peserta ps
       left join pendaftaran pd on pd.id_peserta = ps.id_peserta
       left join lateral (
         select status_verifikasi, jumlah_bayar
           from pembayaran
          where id_pendaftaran = pd.id_pendaftaran
          order by id_pembayaran desc
          limit 1
       ) p on true
       left join akun a on a.peserta_id = ps.id_peserta
      group by ps.id_peserta, ps.nama_peserta, ps.asal_sekolah, ps.email, ps.no_telepon,
               ps.username_tlx, ps.tanggal_daftar, a.login_key
      order by ps.nama_peserta`,
  );
}

export type PesertaInput = {
  nama_peserta: string;
  asal_sekolah: string;
  email: string;
  no_telepon: string;
  username_tlx: string;
};

export async function createPeserta(
  input: PesertaInput,
  passwordHash: string,
): Promise<number> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const res = await client.query<{ id_peserta: number }>(
      `insert into peserta (nama_peserta, asal_sekolah, email, no_telepon, username_tlx)
       values ($1, $2, $3, $4, $5)
       returning id_peserta`,
      [
        input.nama_peserta,
        input.asal_sekolah,
        input.email,
        input.no_telepon,
        input.username_tlx,
      ],
    );
    const id = res.rows[0].id_peserta;
    await client.query(
      `insert into akun (login_key, password_hash, peserta_id)
       values (lower($1), $2, $3)`,
      [input.email, passwordHash, id],
    );
    await client.query("commit");
    return id;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function updatePeserta(id: number, input: PesertaInput): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const res = await client.query(
      `update peserta
          set nama_peserta = $2, asal_sekolah = $3, email = $4, no_telepon = $5,
              username_tlx = $6
        where id_peserta = $1
        returning email`,
      [
        id,
        input.nama_peserta,
        input.asal_sekolah,
        input.email,
        input.no_telepon,
        input.username_tlx,
      ],
    );
    if (!res.rowCount) throw new Error("Peserta tidak ditemukan.");
    await client.query(`update akun set login_key = lower($2) where peserta_id = $1`, [
      id,
      input.email,
    ]);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function listTahap(): Promise<TahapRow[]> {
  return query<TahapRow>(
    `select id_tahap, nama_tahap, mode_pelaksanaan, biaya_pendaftaran::text,
            kuota_lolos, tanggal_mulai::text, tanggal_selesai::text,
            jumlah_pendaftar::int, jumlah_terdaftar::int
       from v_tahap_ringkas
      order by tanggal_mulai`,
  );
}

export type TahapInput = {
  nama_tahap: string;
  mode_pelaksanaan: "Online" | "Offline";
  biaya_pendaftaran: string;
  kuota_lolos: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
};

export async function createTahap(input: TahapInput): Promise<number> {
  const row = await queryOne<{ id_tahap: number }>(
    `insert into tahap_lomba
       (nama_tahap, mode_pelaksanaan, biaya_pendaftaran, kuota_lolos, tanggal_mulai, tanggal_selesai)
     values ($1, $2, $3, $4, $5, $6)
     returning id_tahap`,
    [
      input.nama_tahap,
      input.mode_pelaksanaan,
      input.biaya_pendaftaran,
      input.kuota_lolos,
      input.tanggal_mulai,
      input.tanggal_selesai,
    ],
  );
  return row!.id_tahap;
}

export async function updateTahap(id: number, input: TahapInput): Promise<void> {
  await query(
    `update tahap_lomba
        set nama_tahap = $2, mode_pelaksanaan = $3, biaya_pendaftaran = $4,
            kuota_lolos = $5, tanggal_mulai = $6, tanggal_selesai = $7
      where id_tahap = $1`,
    [
      id,
      input.nama_tahap,
      input.mode_pelaksanaan,
      input.biaya_pendaftaran,
      input.kuota_lolos,
      input.tanggal_mulai,
      input.tanggal_selesai,
    ],
  );
}

export async function getLaporan(): Promise<LaporanRow[]> {
  return query<LaporanRow>(
    `select id_tahap, nama_tahap, biaya_pendaftaran::text,
            jumlah_pendaftar::int, pembayaran_lunas::int,
            pembayaran_pending::int, pembayaran_ditolak::int,
            omzet_lunas::text, potensi_omzet::text, rata_bayar_lunas::text
       from v_laporan_keuangan
      order by id_tahap`,
  );
}

export async function getKlasemen(idTahap?: number): Promise<KlasemenRow[]> {
  const params: unknown[] = [];
  const where = idTahap ? "where id_tahap = $1" : "";
  if (idTahap) params.push(idTahap);
  return query<KlasemenRow>(
    `select id_tahap, nama_tahap, id_peserta, nama_peserta, asal_sekolah, username_tlx,
            skor::text, peringkat::int
       from v_klasemen
      ${where}
      order by id_tahap, peringkat`,
    params,
  );
}

export async function getPendaftaranSiapSkor(idTahap: number): Promise<PendaftaranRow[]> {
  return query<PendaftaranRow>(
    `select pd.id_pendaftaran, pd.id_peserta, ps.nama_peserta, ps.asal_sekolah,
            tl.id_tahap, tl.nama_tahap, pd.tanggal_registrasi::text,
            pd.status_pendaftaran,
            p.status_verifikasi, p.metode_pembayaran, p.jumlah_bayar::text,
            h.skor::text, null::int as peringkat
       from pendaftaran pd
       join peserta ps     on ps.id_peserta = pd.id_peserta
       join tahap_lomba tl on tl.id_tahap = pd.id_tahap
       left join lateral (
         select status_verifikasi, metode_pembayaran, jumlah_bayar
           from pembayaran
          where id_pendaftaran = pd.id_pendaftaran
          order by id_pembayaran desc
          limit 1
       ) p on true
       left join hasil h on h.id_pendaftaran = pd.id_pendaftaran
      where pd.id_tahap = $1
        and pd.status_pendaftaran = 'Terdaftar'
      order by ps.nama_peserta`,
    [idTahap],
  );
}

export async function deletePeserta(idPeserta: number): Promise<void> {
  await query(`delete from peserta where id_peserta = $1`, [idPeserta]);
}

export async function deleteTahap(idTahap: number): Promise<void> {
  await query(`delete from tahap_lomba where id_tahap = $1`, [idTahap]);
}

export async function inputHasil(
  idPendaftaran: number,
  idPanitia: number,
  skor: number,
): Promise<void> {
  await query(
    `insert into hasil (id_pendaftaran, id_panitia, skor)
     values ($1, $2, $3)
     on conflict (id_pendaftaran)
     do update set skor = excluded.skor, id_panitia = excluded.id_panitia, waktu_input = now()`,
    [idPendaftaran, idPanitia, skor],
  );
}
```

---

## 2. Fitur Pencarian dan Filter yang Sudah Ada

Hasil penelusuran `app/panitia/` dan `app/peserta/` (pola `searchParams`, `<select>`, `type="search"`, `placeholder`, `.filter(`).

### 2.1 Ringkasan

| Rute | Filter | Pencarian teks | Mekanisme |
|---|---|---|---|
| `/panitia/pendaftaran` | **Tahap** dan **Status pendaftaran** | tidak ada | `<form method="get">` → query string `?tahap=&status=` |
| `/panitia/hasil` | **Tahap** (satu pilihan aktif) | tidak ada | chip `<Link href="/panitia/hasil?tahap=N">` |
| `/panitia/pembayaran` | tidak ada | tidak ada | hanya hitungan `Pending` di judul |
| `/panitia/peserta` | tidak ada | tidak ada | tabel penuh |
| `/panitia/tahap` | tidak ada | tidak ada | tabel penuh |
| `/panitia/laporan` | tidak ada | tidak ada | tabel penuh |
| `/panitia` (dasbor) | tidak ada | tidak ada | agregasi per tahap |
| `/peserta` | tidak ada | tidak ada | kartu status |
| `/peserta/daftar` | tidak ada | tidak ada | kelayakan tahap dihitung otomatis |
| `/peserta/pembayaran/[id]` | tidak ada | tidak ada | halaman detail tagihan |

**Kesimpulan: tidak ada satu pun input pencarian teks (search box) di seluruh aplikasi.** Yang tersedia hanya dua filter berbasis query string, keduanya di sisi panitia.

### 2.2 `app/panitia/pendaftaran/page.tsx` — filter tahap + status

Form GET dengan dua `<select>` dan tombol **Terapkan**. Nilai dibaca lewat `searchParams`, lalu diteruskan sebagai parameter query:

```tsx
const { tahap: qTahap, status: qStatus } = await searchParams;
const [tahap, rows] = await Promise.all([
  listTahap(),
  listPendaftaran({
    idTahap: qTahap ? Number(qTahap) : undefined,
    status: qStatus || undefined,
  }),
]);
```

Opsi status: `Menunggu Pembayaran`, `Terdaftar`, `Ditolak`. Bila hasil kosong, tampil "Tidak ada pendaftaran pada filter ini."

Di lapisan query, filter dibangun dinamis dengan parameter posisional (aman dari SQL injection):

```ts
if (filter?.idTahap) {
  params.push(filter.idTahap);
  where.push(`pd.id_tahap = $${params.length}`);
}
if (filter?.status) {
  params.push(filter.status);
  where.push(`pd.status_pendaftaran = $${params.length}`);
}
```

### 2.3 `app/panitia/hasil/page.tsx` — filter tahap berbentuk chip

Tidak memakai form; setiap tahap dirender sebagai tautan. Tahap aktif ditandai warna `mint`. Bila `?tahap=` kosong, dipakai tahap pertama.

```tsx
const aktif = qTahap ? Number(qTahap) : (tahap[0]?.id_tahap ?? 0);
```

### 2.4 Bagian yang memakai `.filter()` tetapi bukan fitur filter UI

Agar tidak salah tulis di laporan:

| Berkas | Pemakaian | Sifat |
|---|---|---|
| `app/panitia/page.tsx` | `klasemen.filter(k => k.id_tahap === l.id_tahap)` | pengelompokan data untuk tampilan, bukan filter pengguna |
| `app/panitia/pembayaran/page.tsx` | `rows.filter(r => r.status_verifikasi === "Pending")` | penghitungan jumlah antrean |
| `app/peserta/daftar/page.tsx` | `tahap.filter(t => !t.sudah_terdaftar && t.dibuka && t.memenuhi_syarat)` | penentuan tahap yang boleh didaftar |

### 2.5 Celah yang bisa ditulis sebagai saran pengembangan

- Belum ada pencarian nama/email/username TLX pada tabel peserta dan pembayaran; data selalu dimuat penuh.
- Belum ada paginasi; seluruh baris dirender sekaligus.
- Filter belum bisa dikombinasikan dengan rentang tanggal atau kata kunci.

---

## 3. Keluaran Query Read-Only

Dijalankan langsung dengan `psql` pada basis data lokal.

### 3.1 Jumlah baris seluruh tabel

```
    tabel    | jumlah 
-------------+--------
 akun        |     13
 hasil       |     12
 panitia     |      3
 pembayaran  |     16
 pendaftaran |     16
 peserta     |     10
 tahap_lomba |      2
(7 rows)
```

### 3.2 `SELECT * FROM v_klasemen;`

```
 id_hasil | id_pendaftaran | id_tahap |    nama_tahap     | id_peserta |    nama_peserta    |  asal_sekolah   | username_tlx  | skor  |      waktu_input       | peringkat 
----------+----------------+----------+-------------------+------------+--------------------+-----------------+---------------+-------+------------------------+-----------
        1 |              1 |        1 | Penyisihan Online |          1 | Anindya Prameswari | SMAN 1 Surabaya | anindya_pr    | 92.00 | 2026-12-21 09:00:00+00 |         1
        2 |              2 |        1 | Penyisihan Online |          2 | Bagas Prakoso      | SMAN 2 Surabaya | bagas.prakoso | 88.00 | 2026-12-21 09:05:00+00 |         2
        3 |              3 |        1 | Penyisihan Online |          3 | Citra Maharani     | SMAN 5 Surabaya | citra_mhr     | 85.00 | 2026-12-21 09:10:00+00 |         3
        4 |              4 |        1 | Penyisihan Online |          4 | Dimas Saputra      | SMAN 1 Sidoarjo | dimassptr     | 79.00 | 2026-12-21 09:15:00+00 |         4
        5 |              5 |        1 | Penyisihan Online |          5 | Elina Kusuma       | SMAN 3 Malang   | elina.kusuma  | 74.00 | 2026-12-21 09:20:00+00 |         5
        6 |              6 |        1 | Penyisihan Online |          6 | Fajar Ramadhan     | SMAN 1 Gresik   | fajar.rmd     | 68.00 | 2026-12-21 09:25:00+00 |         6
        7 |              9 |        1 | Penyisihan Online |          9 | Intan Permata      | SMAN 4 Surabaya | intan.permata | 61.00 | 2026-12-21 09:30:00+00 |         7
        8 |             10 |        1 | Penyisihan Online |         10 | Joko Santoso       | SMAN 1 Lamongan | jokosantoso   | 55.00 | 2026-12-21 09:35:00+00 |         8
        9 |             11 |        2 | Final Offline     |          1 | Anindya Prameswari | SMAN 1 Surabaya | anindya_pr    | 95.00 | 2027-01-10 08:00:00+00 |         1
       10 |             12 |        2 | Final Offline     |          2 | Bagas Prakoso      | SMAN 2 Surabaya | bagas.prakoso | 90.00 | 2027-01-10 08:05:00+00 |         2
       11 |             13 |        2 | Final Offline     |          3 | Citra Maharani     | SMAN 5 Surabaya | citra_mhr     | 87.00 | 2027-01-10 08:10:00+00 |         3
       12 |             14 |        2 | Final Offline     |          4 | Dimas Saputra      | SMAN 1 Sidoarjo | dimassptr     | 80.00 | 2027-01-10 08:15:00+00 |         4
(12 rows)
```

### 3.3 `SELECT * FROM v_tahap_ringkas;`

```
 id_tahap |    nama_tahap     | mode_pelaksanaan | biaya_pendaftaran | kuota_lolos | tanggal_mulai | tanggal_selesai | jumlah_pendaftar | jumlah_terdaftar 
----------+-------------------+------------------+-------------------+-------------+---------------+-----------------+------------------+------------------
        1 | Penyisihan Online | Online           |          50000.00 |           6 | 2026-12-20    | 2026-12-21      |               10 |                8
        2 | Final Offline     | Offline          |         100000.00 |           3 | 2027-01-10    | 2027-01-10      |                6 |                5
(2 rows)
```

### 3.4 `SELECT * FROM v_laporan_keuangan;`

```
 id_tahap |    nama_tahap     | biaya_pendaftaran | jumlah_pendaftar | pembayaran_lunas | pembayaran_pending | pembayaran_ditolak | omzet_lunas | potensi_omzet | rata_bayar_lunas 
----------+-------------------+-------------------+------------------+------------------+--------------------+--------------------+-------------+---------------+------------------
        1 | Penyisihan Online |          50000.00 |               10 |                8 |                  1 |                  1 |   400000.00 |     450000.00 |         50000.00
        2 | Final Offline     |         100000.00 |                6 |                5 |                  1 |                  0 |   500000.00 |     600000.00 |        100000.00
(2 rows)
```

---

## 4. Uji Constraint, Trigger, dan Transaksi

Semua perintah berada di dalam satu transaksi. Setiap skenario dibungkus `SAVEPOINT`, dan setelah kegagalan dijalankan `ROLLBACK TO SAVEPOINT`, sehingga transaksi tetap hidup sampai `ROLLBACK` terakhir.

### 4.1 Berkas uji

Isi lengkap `.backup/uji-final.sql` yang dijalankan:

```sql
\pset pager off
\pset footer on

\echo '=============================================================='
\echo 'A. ROW COUNT SEMUA TABEL'
\echo '=============================================================='
select 'peserta' as tabel, count(*) as jumlah from peserta
union all select 'tahap_lomba', count(*) from tahap_lomba
union all select 'panitia',     count(*) from panitia
union all select 'pendaftaran', count(*) from pendaftaran
union all select 'pembayaran',  count(*) from pembayaran
union all select 'hasil',       count(*) from hasil
union all select 'akun',        count(*) from akun
order by tabel;

\echo ''
\echo '=============================================================='
\echo 'B. VIEW v_klasemen'
\echo '=============================================================='
select * from v_klasemen;

\echo ''
\echo '=============================================================='
\echo 'C. VIEW v_tahap_ringkas'
\echo '=============================================================='
select * from v_tahap_ringkas;

\echo ''
\echo '=============================================================='
\echo 'D. VIEW v_laporan_keuangan'
\echo '=============================================================='
select * from v_laporan_keuangan;

\echo ''
\echo '=============================================================='
\echo 'E. UJI CONSTRAINT / TRIGGER / TRANSAKSI (semua di dalam BEGIN)'
\echo '=============================================================='

begin;

\echo ''
\echo '--- E1. biaya_pendaftaran negatif (-50000) ---'
savepoint s1;
insert into tahap_lomba
  (nama_tahap, mode_pelaksanaan, biaya_pendaftaran, kuota_lolos, tanggal_mulai, tanggal_selesai)
values ('UJI biaya negatif', 'Online', -50000, 3, '2027-02-01', '2027-02-02');
rollback to savepoint s1;

\echo ''
\echo '--- E2a. kuota_lolos = 0 ---'
savepoint s2a;
insert into tahap_lomba
  (nama_tahap, mode_pelaksanaan, biaya_pendaftaran, kuota_lolos, tanggal_mulai, tanggal_selesai)
values ('UJI kuota nol', 'Online', 10000, 0, '2027-02-01', '2027-02-02');
rollback to savepoint s2a;

\echo ''
\echo '--- E2b. kuota_lolos negatif (-1) ---'
savepoint s2b;
insert into tahap_lomba
  (nama_tahap, mode_pelaksanaan, biaya_pendaftaran, kuota_lolos, tanggal_mulai, tanggal_selesai)
values ('UJI kuota negatif', 'Online', 10000, -1, '2027-02-01', '2027-02-02');
rollback to savepoint s2b;

\echo ''
\echo '--- E3. tanggal_selesai < tanggal_mulai ---'
savepoint s3;
insert into tahap_lomba
  (nama_tahap, mode_pelaksanaan, biaya_pendaftaran, kuota_lolos, tanggal_mulai, tanggal_selesai)
values ('UJI tanggal terbalik', 'Online', 10000, 3, '2027-03-10', '2027-03-01');
rollback to savepoint s3;

\echo ''
\echo '--- E4. pendaftaran duplikat (id_peserta=1, id_tahap=1) ---'
savepoint s4;
insert into pendaftaran (id_peserta, id_tahap, status_pendaftaran)
values (1, 1, 'Terdaftar');
rollback to savepoint s4;

\echo ''
\echo '--- E5. skor di luar 0-100 (150) untuk pendaftaran 15 yang sudah lunas ---'
savepoint s5;
insert into hasil (id_pendaftaran, id_panitia, skor)
values (15, 3, 150);
rollback to savepoint s5;

\echo ''
\echo '--- E6. hasil untuk pendaftaran 7 yang masih Menunggu Pembayaran (trigger) ---'
savepoint s6;
insert into hasil (id_pendaftaran, id_panitia, skor)
values (7, 3, 80);
rollback to savepoint s6;

\echo ''
\echo '--- E7a. username_tlx duplikat (anindya_pr sudah dipakai peserta 1) ---'
savepoint s7a;
insert into peserta (nama_peserta, asal_sekolah, email, no_telepon, username_tlx)
values ('UJI dup tlx', 'SMAN Uji', 'uji.dup@example.com', '081200000001', 'anindya_pr');
rollback to savepoint s7a;

\echo ''
\echo '--- E7b. username_tlx berspasi ---'
savepoint s7b;
insert into peserta (nama_peserta, asal_sekolah, email, no_telepon, username_tlx)
values ('UJI spasi', 'SMAN Uji', 'uji.spasi@example.com', '081200000002', 'ada spasi');
rollback to savepoint s7b;

\echo ''
\echo '--- E7c. username_tlx huruf besar ---'
savepoint s7c;
insert into peserta (nama_peserta, asal_sekolah, email, no_telepon, username_tlx)
values ('UJI kapital', 'SMAN Uji', 'uji.kapital@example.com', '081200000003', 'AdaKapital');
rollback to savepoint s7c;

\echo ''
\echo '--- E7d. username_tlx terlalu pendek (2 karakter) ---'
savepoint s7d;
insert into peserta (nama_peserta, asal_sekolah, email, no_telepon, username_tlx)
values ('UJI pendek', 'SMAN Uji', 'uji.pendek@example.com', '081200000004', 'ab');
rollback to savepoint s7d;

\echo ''
\echo '--- E8. hapus peserta 1 yang punya pendaftaran (CASCADE vs RESTRICT) ---'
\echo 'sebelum:'
select (select count(*) from pendaftaran where id_peserta = 1) as pendaftaran_peserta_1,
       (select count(*) from pembayaran p join pendaftaran d on d.id_pendaftaran = p.id_pendaftaran
         where d.id_peserta = 1) as pembayaran_peserta_1,
       (select count(*) from hasil h join pendaftaran d on d.id_pendaftaran = h.id_pendaftaran
         where d.id_peserta = 1) as hasil_peserta_1;
savepoint s8;
delete from peserta where id_peserta = 1;
\echo 'setelah DELETE (masih di dalam transaksi):'
select (select count(*) from pendaftaran where id_peserta = 1) as pendaftaran_peserta_1,
       (select count(*) from pembayaran p join pendaftaran d on d.id_pendaftaran = p.id_pendaftaran
         where d.id_peserta = 1) as pembayaran_peserta_1,
       (select count(*) from hasil h join pendaftaran d on d.id_pendaftaran = h.id_pendaftaran
         where d.id_peserta = 1) as hasil_peserta_1;
rollback to savepoint s8;
\echo 'setelah ROLLBACK TO SAVEPOINT:'
select (select count(*) from pendaftaran where id_peserta = 1) as pendaftaran_peserta_1,
       (select count(*) from peserta where id_peserta = 1) as peserta_1_ada;

\echo ''
\echo '--- E9a. hapus tahap yang masih dirujuk pendaftaran (RESTRICT) ---'
savepoint s9;
delete from tahap_lomba where id_tahap = 1;
rollback to savepoint s9;

\echo ''
\echo '--- E9b. hapus salah satu panitia yang menginput hasil (RESTRICT) ---'
savepoint s9b;
delete from panitia where id_panitia = 3;
rollback to savepoint s9b;

\echo ''
\echo '--- E9c. hapus panitia 2 yang memverifikasi pembayaran (SET NULL) ---'
savepoint s9c;
select count(*) as pembayaran_dengan_verifikator_sebelum from pembayaran where id_panitia is not null;
delete from panitia where id_panitia = 2;
select count(*) as pembayaran_dengan_verifikator_sesudah from pembayaran where id_panitia is not null;
select count(*) as pembayaran_tanpa_verifikator_sesudah from pembayaran where id_panitia is null;
rollback to savepoint s9c;
select count(*) as pembayaran_dengan_verifikator_setelah_rollback from pembayaran where id_panitia is not null;

\echo ''
\echo '--- E10. bukti ROLLBACK: jumlah baris sebelum dan sesudah transaksi ---'
select count(*) as pendaftaran_sebelum from pendaftaran;
select count(*) as pembayaran_sebelum from pembayaran;
select count(*) as hasil_sebelum from hasil;
select count(*) as peserta_sebelum from peserta;

\echo ''
\echo '--- E10b. sisipkan 1 baris di dalam transaksi yang akan dibatalkan ---'
savepoint s10;
insert into peserta (nama_peserta, asal_sekolah, email, no_telepon, username_tlx)
values ('UJI rollback', 'SMAN Uji', 'uji.rollback@example.com', '081200000009', 'uji_rollback');
select count(*) as peserta_di_dalam_transaksi from peserta;
rollback to savepoint s10;
select count(*) as peserta_setelah_rollback_to_savepoint from peserta;

rollback;

\echo ''
\echo '--- E10c. sesudah ROLLBACK total, di luar transaksi ---'
select count(*) as peserta_akhir from peserta;
select count(*) as pendaftaran_akhir from pendaftaran;
select count(*) as pembayaran_akhir from pembayaran;
select count(*) as hasil_akhir from hasil;
select count(*) as tahap_akhir from tahap_lomba;

\echo ''
\echo '--- sisa data uji (harus 0) ---'
select count(*) as sisa_data_uji from peserta where username_tlx like 'uji%' or nama_peserta like 'UJI%';
select count(*) as sisa_tahap_uji from tahap_lomba where nama_tahap like 'UJI%';
```

### 4.2 Keluaran mentah `psql`

```
BEGIN

--- E1. biaya_pendaftaran negatif (-50000) ---
SAVEPOINT
psql:/tmp/uji-final.sql:46: ERROR:  new row for relation "tahap_lomba" violates check constraint "tahap_biaya_ck"
DETAIL:  Failing row contains (3, UJI biaya negatif, Online, -50000.00, 3, 2027-02-01, 2027-02-02).
ROLLBACK

--- E2a. kuota_lolos = 0 ---
SAVEPOINT
INSERT 0 1
ROLLBACK

--- E2b. kuota_lolos negatif (-1) ---
SAVEPOINT
psql:/tmp/uji-final.sql:62: ERROR:  new row for relation "tahap_lomba" violates check constraint "tahap_kuota_ck"
DETAIL:  Failing row contains (5, UJI kuota negatif, Online, 10000.00, -1, 2027-02-01, 2027-02-02).
ROLLBACK

--- E3. tanggal_selesai < tanggal_mulai ---
SAVEPOINT
psql:/tmp/uji-final.sql:70: ERROR:  new row for relation "tahap_lomba" violates check constraint "tahap_tanggal_ck"
DETAIL:  Failing row contains (6, UJI tanggal terbalik, Online, 10000.00, 3, 2027-03-10, 2027-03-01).
ROLLBACK

--- E4. pendaftaran duplikat (id_peserta=1, id_tahap=1) ---
SAVEPOINT
psql:/tmp/uji-final.sql:77: ERROR:  duplicate key value violates unique constraint "pendaftaran_unik"
DETAIL:  Key (id_peserta, id_tahap)=(1, 1) already exists.
ROLLBACK

--- E5. skor di luar 0-100 (150) untuk pendaftaran 15 yang sudah lunas ---
SAVEPOINT
psql:/tmp/uji-final.sql:84: ERROR:  new row for relation "hasil" violates check constraint "hasil_skor_ck"
DETAIL:  Failing row contains (13, 15, 3, 150.00, 2026-12-14 04:40:01.281482+00).
ROLLBACK

--- E6. hasil untuk pendaftaran 7 yang masih Menunggu Pembayaran (trigger) ---
SAVEPOINT
psql:/tmp/uji-final.sql:91: ERROR:  Skor hanya dapat diinput setelah pembayaran Lunas (pendaftaran 7)
CONTEXT:  PL/pgSQL function fn_hasil_validasi() line 6 at RAISE
ROLLBACK

--- E7a. username_tlx duplikat (anindya_pr sudah dipakai peserta 1) ---
SAVEPOINT
psql:/tmp/uji-final.sql:98: ERROR:  duplicate key value violates unique constraint "peserta_tlx_uq"
DETAIL:  Key (username_tlx)=(anindya_pr) already exists.
ROLLBACK

--- E7b. username_tlx berspasi ---
SAVEPOINT
psql:/tmp/uji-final.sql:105: ERROR:  new row for relation "peserta" violates check constraint "peserta_tlx_format"
DETAIL:  Failing row contains (12, UJI spasi, SMAN Uji, uji.spasi@example.com, 081200000002, ada spasi, 2026-12-14 04:40:01.281482+00).
ROLLBACK

--- E7c. username_tlx huruf besar ---
SAVEPOINT
psql:/tmp/uji-final.sql:112: ERROR:  new row for relation "peserta" violates check constraint "peserta_tlx_format"
DETAIL:  Failing row contains (13, UJI kapital, SMAN Uji, uji.kapital@example.com, 081200000003, AdaKapital, 2026-12-14 04:40:01.281482+00).
ROLLBACK

--- E7d. username_tlx terlalu pendek (2 karakter) ---
SAVEPOINT
psql:/tmp/uji-final.sql:119: ERROR:  new row for relation "peserta" violates check constraint "peserta_tlx_format"
DETAIL:  Failing row contains (14, UJI pendek, SMAN Uji, uji.pendek@example.com, 081200000004, ab, 2026-12-14 04:40:01.281482+00).
ROLLBACK

--- E8. hapus peserta 1 yang punya pendaftaran (CASCADE vs RESTRICT) ---
sebelum:
 pendaftaran_peserta_1 | pembayaran_peserta_1 | hasil_peserta_1 
-----------------------+----------------------+-----------------
                     2 |                    2 |               2
(1 row)

SAVEPOINT
DELETE 1
setelah DELETE (masih di dalam transaksi):
 pendaftaran_peserta_1 | pembayaran_peserta_1 | hasil_peserta_1 
-----------------------+----------------------+-----------------
                     0 |                    0 |               0
(1 row)

ROLLBACK
setelah ROLLBACK TO SAVEPOINT:
 pendaftaran_peserta_1 | peserta_1_ada 
-----------------------+---------------
                     2 |             1
(1 row)


--- E9a. hapus tahap yang masih dirujuk pendaftaran (RESTRICT) ---
SAVEPOINT
psql:/tmp/uji-final.sql:146: ERROR:  update or delete on table "tahap_lomba" violates foreign key constraint "pendaftaran_tahap_fk" on table "pendaftaran"
DETAIL:  Key (id_tahap)=(1) is still referenced from table "pendaftaran".
ROLLBACK

--- E9b. hapus salah satu panitia yang menginput hasil (RESTRICT) ---
SAVEPOINT
psql:/tmp/uji-final.sql:152: ERROR:  update or delete on table "panitia" violates foreign key constraint "hasil_panitia_fk" on table "hasil"
DETAIL:  Key (id_panitia)=(3) is still referenced from table "hasil".
ROLLBACK

--- E9c. hapus panitia 2 yang memverifikasi pembayaran (SET NULL) ---
SAVEPOINT
 pembayaran_dengan_verifikator_sebelum 
---------------------------------------
                                    14
(1 row)

DELETE 1
 pembayaran_dengan_verifikator_sesudah 
---------------------------------------
                                     0
(1 row)

 pembayaran_tanpa_verifikator_sesudah 
--------------------------------------
                                   16
(1 row)

ROLLBACK
 pembayaran_dengan_verifikator_setelah_rollback 
------------------------------------------------
                                             14
(1 row)


--- E10. bukti ROLLBACK: jumlah baris sebelum dan sesudah transaksi ---
 pendaftaran_sebelum 
---------------------
                  16
(1 row)

 pembayaran_sebelum 
--------------------
                 16
(1 row)

 hasil_sebelum 
---------------
            12
(1 row)

 peserta_sebelum 
-----------------
              10
(1 row)


--- E10b. sisipkan 1 baris di dalam transaksi yang akan dibatalkan ---
SAVEPOINT
INSERT 0 1
 peserta_di_dalam_transaksi 
----------------------------
                         11
(1 row)

ROLLBACK
 peserta_setelah_rollback_to_savepoint 
---------------------------------------
                                    10
(1 row)

ROLLBACK

--- E10c. sesudah ROLLBACK total, di luar transaksi ---
 peserta_akhir 
---------------
            10
(1 row)

 pendaftaran_akhir 
-------------------
                16
(1 row)

 pembayaran_akhir 
------------------
               16
(1 row)

 hasil_akhir 
-------------
          12
(1 row)

 tahap_akhir 
-------------
           2
(1 row)


--- sisa data uji (harus 0) ---
 sisa_data_uji 
---------------
             0
(1 row)

 sisa_tahap_uji 
----------------
              0
(1 row)
```

### 4.3 Tabel ringkas hasil uji

| Kode | Skenario | Constraint / objek | Hasil |
|---|---|---|---|
| E1 | `biaya_pendaftaran` = −50000 | `tahap_biaya_ck` | ditolak |
| E2a | `kuota_lolos` = 0 | `tahap_kuota_ck` (`>= 0`) | **diterima** — lihat catatan 5.1 |
| E2b | `kuota_lolos` = −1 | `tahap_kuota_ck` | ditolak |
| E3 | `tanggal_selesai` < `tanggal_mulai` | `tahap_tanggal_ck` | ditolak |
| E4 | pendaftaran (1, 1) dua kali | `pendaftaran_unik` | ditolak |
| E5 | `skor` = 150 | `hasil_skor_ck` | ditolak |
| E6 | `hasil` untuk pendaftaran belum lunas | `trg_hasil_validasi` | ditolak |
| E7a | `username_tlx` = `anindya_pr` (duplikat) | `peserta_tlx_uq` | ditolak |
| E7b | `username_tlx` = `ada spasi` | `peserta_tlx_format` | ditolak |
| E7c | `username_tlx` = `AdaKapital` | `peserta_tlx_format` | ditolak |
| E7d | `username_tlx` = `ab` (2 karakter) | `peserta_tlx_format` | ditolak |
| E8 | hapus peserta 1 | `pendaftaran_peserta_fk` `ON DELETE CASCADE` | **berhasil**, 2 pendaftaran + 2 pembayaran + 2 hasil ikut terhapus, lalu dipulihkan `ROLLBACK` |
| E9a | hapus tahap 1 | `pendaftaran_tahap_fk` `ON DELETE RESTRICT` | ditolak |
| E9b | hapus panitia 3 | `hasil_panitia_fk` `ON DELETE RESTRICT` | ditolak |
| E9c | hapus panitia 2 | `pembayaran_panitia_fk` `ON DELETE SET NULL` | berhasil, 14 pembayaran jadi `NULL`, lalu dipulihkan |
| E10 | sisip 1 peserta lalu `ROLLBACK` | transaksi | 10 → 11 → 10 |

### 4.4 Bukti tidak ada data uji yang tertinggal

```
 peserta_akhir    | 10
 pendaftaran_akhir| 16
 pembayaran_akhir | 16
 hasil_akhir      | 12
 tahap_akhir      |  2
 sisa_data_uji    |  0
 sisa_tahap_uji   |  0
```

Catatan teknis: `IDENTITY` memakai sequence yang **tidak** ikut ter-rollback, jadi `DETAIL: Failing row contains (12, ...)` menampilkan nomor yang melompat dari 10 baris yang ada. Itu normal pada PostgreSQL dan tidak mengubah jumlah baris. Sequence sudah dikembalikan ke nilai maksimum (`peserta` = 10, `tahap_lomba` = 2, `pendaftaran` = 16, `hasil` = 12) setelah pengujian.

---

## 5. Temuan yang Perlu Dikoreksi di Laporan

Bagian ini penting: dua butir di `docs/LAPORAN_IMPLEMENTASI.md` **tidak sesuai** dengan perilaku basis data yang sebenarnya. Jangan disalin apa adanya.

### 5.1 `kuota_lolos = 0` TIDAK ditolak

Laporan §5.1 butir 2 menulis "`kuota_lolos` = 0 → ditolak". Kenyataannya constraint-nya:

```sql
constraint tahap_kuota_ck check (kuota_lolos >= 0)
```

Sehingga `0` **diterima** (output E2a: `INSERT 0 1`), dan yang ditolak hanya nilai negatif (E2b). Kalimat yang benar: "`kuota_lolos` negatif ditolak; nilai 0 diterima karena tahap boleh tidak meloloskan peserta (mis. babak final)."

### 5.2 Hapus `PESERTA` TIDAK ditolak — justru CASCADE

Laporan §5.1 butir 7 menulis "Hapus `PESERTA` yang masih punya `PENDAFTARAN` → ditolak (FK RESTRICT)". Kenyataannya:

```sql
constraint pendaftaran_peserta_fk
  foreign key (id_peserta) references peserta (id_peserta)
  on update cascade on delete cascade
```

Output E8: `DELETE 1` berhasil, dan pendaftaran/pembayaran/hasil milik peserta itu ikut terhapus (2 → 0). Yang berperilaku `RESTRICT` adalah `pendaftaran_tahap_fk` (E9a) dan `hasil_panitia_fk` (E9b).

Kalimat yang benar: "Hapus `PESERTA` menghapus seluruh riwayat pendaftaran, pembayaran, dan hasilnya (`CASCADE`). Hapus `TAHAP_LOMBA` yang sudah punya pendaftaran ditolak (`RESTRICT`)."

### 5.3 Konsekuensi untuk BAB 5

Bila BAB 5 memakai tabel "skenario penolakan", susun ulang menjadi:

| No | Skenario | Ekspektasi |
|---|---|---|
| 1 | `biaya_pendaftaran` negatif | ditolak |
| 2 | `kuota_lolos` negatif | ditolak |
| 3 | `tanggal_selesai` < `tanggal_mulai` | ditolak |
| 4 | pendaftaran ganda (peserta, tahap) | ditolak |
| 5 | `skor` di luar 0–100 | ditolak |
| 6 | `hasil` untuk pendaftaran belum lunas | ditolak trigger |
| 7 | `username_tlx` duplikat | ditolak |
| 8 | `username_tlx` format salah | ditolak |
| 9 | hapus tahap yang sudah punya pendaftaran | ditolak (RESTRICT) |
| 10 | hapus panitia yang sudah input skor | ditolak (RESTRICT) |
| 11 | hapus peserta | berhasil (CASCADE), dibuktikan dengan hitungan sebelum/sesudah |

---

## 6. Ringkasan Angka untuk BAB 5

| Metrik | Nilai |
|---|---|
| Tabel domain | 6 (`peserta`, `tahap_lomba`, `panitia`, `pendaftaran`, `pembayaran`, `hasil`) |
| Tabel pendukung | 1 (`akun`) |
| View | 3 |
| Function | 4 (2 fungsi biasa, 2 trigger function) |
| Stored procedure | 2 |
| Trigger | 2 |
| Primary key | 7 |
| Constraint UNIQUE | 8 |
| Constraint CHECK | 12 |
| Foreign key | 8 |
| Total baris data contoh | 72 baris (10 + 2 + 3 + 16 + 16 + 12 + 13) |
| Omzet terverifikasi | Rp 900.000 (Rp 400.000 penyisihan + Rp 500.000 final) |
| Potensi omzet | Rp 1.050.000 (Rp 450.000 + Rp 600.000) |
