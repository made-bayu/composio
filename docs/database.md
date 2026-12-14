# Composio database

PostgreSQL via Supabase. Six domain entities plus one authentication support
table, matching the final project specification.

```
peserta ──< pendaftaran >── tahap_lomba
                 │  │
                 │  └──< pembayaran >── panitia
                 └──1:1── hasil ──────> panitia
```

## Local

```powershell
npx supabase start
npx supabase db reset
npx supabase status
```

Studio: http://127.0.0.1:54323
API: http://127.0.0.1:54321
Postgres: `postgresql://postgres:postgres@127.0.0.1:54322/postgres`

## Migrations

| File | Contents |
|---|---|
| `20261212000100_spec_reset.sql` | Drops the legacy 16-table model, its views, and trigger functions |
| `20261212000200_spec_schema.sql` | 6 domain tables + `akun`, PK/FK, CHECK, UNIQUE, DEFAULT, RLS |
| `20261212000300_spec_views.sql` | `v_klasemen`, `v_laporan_keuangan`, `v_tahap_ringkas` |
| `20261212000400_spec_routines.sql` | 2 functions, 2 procedures, 2 triggers |
| `20261212000500_spec_seed.sql` | 10 peserta, 2 tahap, 3 panitia, 16 pendaftaran, 16 pembayaran, 12 hasil, 13 akun |
| `20261213000100_add_username_tlx.sql` | Additive: backfills and constrains `peserta.username_tlx` on an existing database, then recreates `v_klasemen` |

The superseded 16-table migrations live in `.backup/migrations-legacy/` and are
**not** replayed. They are kept only as a historical reference.

## Tables

| Table | Purpose |
|---|---|
| `peserta` | Individual SMA student. `email` UNIQUE (format CHECK via `position`); `username_tlx` UNIQUE, the TLX account used to solve the problems |
| `tahap_lomba` | Stage (Penyisihan Online / Final Offline); holds `biaya_pendaftaran` and `kuota_lolos` |
| `panitia` | Committee member who verifies payments and inputs scores |
| `pendaftaran` | M:N bridge peserta × tahap. `UNIQUE (id_peserta, id_tahap)` blocks duplicates |
| `pembayaran` | One row per registration; `status_verifikasi` ∈ Pending / Lunas / Ditolak |
| `hasil` | 1:1 with `pendaftaran` (`UNIQUE id_pendaftaran`), `skor` CHECK 0–100 |
| `akun` | Login credentials. Exactly one of `peserta_id` / `panitia_id` is set |

`peringkat` is **not stored** — it is derived by `v_klasemen`, keeping the schema
in 3NF. There is no revenue column either; revenue is aggregated from
`pembayaran`.

## Views

| View | Purpose |
|---|---|
| `v_klasemen` | Per-stage standings via `DENSE_RANK() OVER (PARTITION BY id_tahap ORDER BY skor DESC, waktu_input)` |
| `v_laporan_keuangan` | Revenue per stage: registrants, Lunas/Pending/Ditolak counts, omzet, potential omzet, average payment |
| `v_tahap_ringkas` | Stage summary for the Beranda carousel |

## Functions, procedures, triggers

| Object | Kind | Behaviour |
|---|---|---|
| `fn_status_lunas(int)` | function | TRUE when the registration has a Lunas payment |
| `fn_total_pendapatan_tahap(int)` | function | Verified revenue of one stage |
| `sp_daftar_tahap(peserta, tahap, OUT id)` | procedure | Creates registration + Pending invoice; rejects duplicates, closed windows, and participants outside the previous stage's `kuota_lolos` |
| `sp_verifikasi_pembayaran(id, panitia, status)` | procedure | Updates payment status and records the verifier |
| `trg_pembayaran_sinkron_status` | trigger | Lunas → `Terdaftar`, Ditolak → `Ditolak`, Pending → `Menunggu Pembayaran` |
| `trg_hasil_validasi` | trigger | Rejects score input unless the registration is Lunas **and** Terdaftar |

## Accounts

`login_key` is the public identifier: peserta use their email (lowercase),
panitia use handles `panitia1` / `panitia2` / `panitia3`. Role is derived, not
stored:

```sql
case when peserta_id is not null then 'peserta' else 'panitia' end
```

Demo password: `composio123`.

## Verification

```powershell
node .backup\health.cjs    # tables, views, routines, counts
node .backup\health2.cjs   # UI queries + every constraint
node .backup\health3.cjs   # procedures, triggers, COMMIT/ROLLBACK, FK rules
```

All three scripts read `DATABASE_URL` from `.env.local` and roll back every
mutation, so demo data is never altered.

## Not applied

The legacy SQL-change notes (`composio_sql_changes.md`) and the report delta
(`composio_report_mods.md`) still describe the old 17-table model. Treat them as
superseded when writing BAB 3 and BAB 4.
