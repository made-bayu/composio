# Composio — SQL Changes (for website redesign)

Source: `composio_schema.sql` (PostgreSQL 16, tested). 17 tables = 16 domain + `akun`.

## 1. Schema changes vs. the original report

| Change | Detail | Impact on the website |
|---|---|---|
| **New table `akun`** | Login credentials for mahasiswa, juri and panitia | Login must query `akun`, not `mahasiswa`/`juri` |
| **`anggota_tim.cabang_id` removed** | Table is now only `(tim_id, nrp)`, strict 3NF | Get a member's branch via `JOIN tim ON tim.tim_id = anggota_tim.tim_id` → `tim.cabang_id` |
| **`tim` composite unique removed** | `UNIQUE (tim_id, cabang_id)` dropped (only existed for the old composite FK) | None |
| **`anggota_tim.tim_id`** | Now a plain FK to `tim`, `ON DELETE CASCADE` | Deleting a team removes its members |
| **BR-06 now a trigger** | Was `UNIQUE (nrp, cabang_id)`, now `trg_anggota_satu_tim_per_cabang` | Show a friendly message on this error (see §3) |

## 2. The `akun` table

| Column | Type | Notes |
|---|---|---|
| `akun_id` | SERIAL PK | |
| `login_key` | VARCHAR(120) NOT NULL | NRP (mahasiswa), email (juri), or handle (panitia). Unique case-insensitively |
| `password_hash` | VARCHAR(255) NOT NULL | bcrypt/Argon2id hash, never plain text |
| `mahasiswa_nrp` | CHAR(10) UNIQUE, FK → `mahasiswa(nrp)`, NULL | Filled for mahasiswa accounts |
| `juri_id` | INT UNIQUE, FK → `juri(juri_id)`, NULL | Filled for juri accounts |
| `is_active` | BOOLEAN NOT NULL DEFAULT TRUE | FALSE = cannot log in |
| `last_login` | TIMESTAMPTZ | Update on successful login |
| `created_at` | TIMESTAMPTZ NOT NULL DEFAULT now() | |

**Role is not stored.** Derive it from the foreign keys:

| `mahasiswa_nrp` | `juri_id` | Role |
|---|---|---|
| set | NULL | mahasiswa |
| NULL | set | juri |
| NULL | NULL | panitia |
| set | set | impossible (CHECK `akun_satu_aktor`) |

**Display name** is not stored either. Join to `mahasiswa.nama_lengkap` or `juri.nama_juri`; panitia has none, so show `login_key`.

Login query:

```sql
SELECT a.akun_id, a.password_hash, a.mahasiswa_nrp, a.juri_id,
       CASE WHEN a.mahasiswa_nrp IS NOT NULL THEN 'mahasiswa'
            WHEN a.juri_id       IS NOT NULL THEN 'juri'
            ELSE 'panitia' END AS role
FROM akun a
WHERE LOWER(a.login_key) = LOWER($1) AND a.is_active;
-- verify password in the app, then:
-- UPDATE akun SET last_login = now() WHERE akun_id = $1;
```

Rules the database enforces on `akun`:
- BR-18: one actor per account (`akun_satu_aktor`).
- BR-19: `login_key` unique ignoring case.
- BR-21: `login_key` must equal the NRP (mahasiswa) or the juri's email. If a juri's email changes, `login_key` updates automatically.
- BR-20 (`is_active`) is **not** enforced by the database. The app's login query must check it.

## 3. Business-rule triggers (errors the UI should handle)

These raise `RAISE EXCEPTION` errors with Indonesian messages. Catch them and show them nicely.

| Rule | Trigger / mechanism | When it fires | Message starts with |
|---|---|---|---|
| BR-06 | `trg_anggota_satu_tim_per_cabang` | Student already in another team of the same branch | `Mahasiswa … sudah menjadi anggota tim lain pada cabang …` |
| BR-06 (extra) | `trg_tim_cabang_tetap` | Changing a team's branch after it has members | `Cabang tim … tidak dapat diubah …` |
| BR-07 | deferred `ctrg_tim_integritas` | At COMMIT: team leader is not in `anggota_tim` | `Ketua (…) tim … harus tercatat sebagai anggota` |
| BR-08 min/max | deferred (min), `trg_anggota_cek_maks` (max) | Too few members at COMMIT / too many on insert | `Jumlah anggota tim …` / `… melebihi batas maksimal …` |
| BR-09 | `trg_tim_cek_pendaftaran` | Branch full or past `batas_daftar` | `Kuota cabang … penuh` / `Pendaftaran cabang … ditutup` |
| BR-11 | `trg_partisipasi_cek_urutan` | Team skips a round or joins another branch's round | `Tim … belum lolos babak …` |
| BR-13 | `trg_submisi_cek_bahasa` | Language not allowed for that branch | `Bahasa … tidak diizinkan …` |
| BR-21 | `trg_akun_validasi_login_key` | `login_key` doesn't match NRP/email | `login_key (…) harus sama dengan …` |

**Registration flow (important for the form):** BR-07 and BR-08-min are checked at COMMIT, so create the team and all its members **in one transaction**:

```sql
BEGIN;
INSERT INTO tim (cabang_id, ketua_nrp, nama_tim) VALUES (...) RETURNING tim_id;
INSERT INTO anggota_tim (tim_id, nrp) VALUES (...), (...);  -- include the ketua
COMMIT;  -- BR-07 / BR-08 min checked here
```

Do not insert the team in one request and the members in another.

## 4. Views you can query directly

| View | Use |
|---|---|
| `v_tim_terdaftar` | Team + `terdaftar_resmi` (true if it has a verified payment, BR-10) |
| `v_peringkat_soal` | Ranking for problem-based branches: most distinct AC, then earliest last AC |
| `v_peringkat_juri` | Ranking for judged branches: highest average jury score |
| `v_sisa_kuota` | Registered teams and remaining quota per branch |
| `v_peserta_per_departemen` | Participant count per department |
| `v_pemasukan_edisi` | Income per edition: verified payments and sponsor contracts |

Rankings use `RANK()` per `tahap_id`, so ties share a rank. The ranking logic is the team's own choice and is not specified in the report, so adjust it if needed.

## 5. Deletion behavior (affects admin screens)

- **CASCADE:** deleting a `tim` removes its `anggota_tim`, `pembayaran` and `partisipasi_tahap` (and their submisi/penilaian). Deleting a mahasiswa or juri removes only their `akun`. Deleting a cabang removes its `cabang_bahasa`.
- **NO ACTION (blocked):** master data that is still referenced cannot be deleted: departemen, mahasiswa (if in a team or leading one), edisi, juri (if they have scored), sponsor, bahasa, cabang with teams.
- Handle FK violation errors (`23503`) with a "still in use" message.

## 6. Quick checklist for the redesign

- [ ] Login page queries `akun`; check `is_active`; derive role from FKs
- [ ] Route/guard pages by derived role (mahasiswa / juri / panitia)
- [ ] Team registration = single transaction (team + members)
- [ ] Member's branch comes from `tim.cabang_id` (no `anggota_tim.cabang_id`)
- [ ] Catch trigger errors and show the message text
- [ ] Use the views for leaderboard, quota and income pages
- [ ] Store only password hashes from bcrypt/Argon2id (the seed uses placeholders)
