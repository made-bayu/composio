# Composio database

PostgreSQL via Supabase. 16 competition-domain tables plus `akun` for authentication.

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
| `20261206000100_init_schema.sql` | 16 domain tables, keys, checks |
| `20261206000200_akun.sql` | `akun`, actor FKs, unique `login_key` |
| `20261206000300_triggers.sql` | BR-07, BR-08, BR-09, BR-11, BR-13, BR-18, BR-21 |
| `20261206000400_views.sql` | quota, rankings, reports |
| `20261206000500_rls.sql` | deny anon/authenticated; server uses service role |

## Views

| View | Purpose |
|---|---|
| `v_sisa_kuota` | F-18 remaining quota |
| `v_peringkat_soal` | F-14 ranking for CP/CTF |
| `v_peringkat_proyek` | F-14 ranking for Hackathon/Data Science |
| `v_rekap_pemasukan` | F-15 registration + sponsor revenue |
| `v_partisipasi_departemen` | F-16 participants and teams per department |
| `v_statistik_submisi` | F-17 submissions per language and verdict |

## Accounts

`login_key` is the public identifier:

| Role | `login_key` |
|---|---|
| Mahasiswa | NRP |
| Juri | email (lowercase) |
| Panitia | handle |

Role is derived, not stored:

```sql
case
  when mahasiswa_nrp is not null then 'mahasiswa'
  when juri_id is not null then 'juri'
  else 'panitia'
end
```

Demo password: `composio123`.

## Verify

```powershell
docker exec -i supabase_db_fp_sbd_composio psql -U postgres -d postgres -c "select * from v_sisa_kuota;"
docker exec -i supabase_db_fp_sbd_composio psql -U postgres -d postgres -c "select * from v_peringkat_soal;"
docker exec -i supabase_db_fp_sbd_composio psql -U postgres -d postgres -c "select * from v_peringkat_proyek;"
```
