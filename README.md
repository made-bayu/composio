# Composio — Platform Kompetisi Pemrograman

Aplikasi web untuk kompetisi pemrograman tahunan: pendaftaran tim, verifikasi
pembayaran, substatus babak, submisi, penilaian juri, dan peringkat.

- **Framework:** Next.js 16 (App Router, Server Actions, Turbopack)
- **Database:** PostgreSQL (Supabase)
- **Auth:** kustom terhadap tabel `akun`, sesi JWT di cookie httpOnly (`jose`)
- **Styling:** Tailwind CSS 4

Seluruh data pada `supabase/seed.sql` bersifat fiktif.

## Prasyarat

- Node.js 20+
- Docker Desktop (untuk Supabase lokal)
- Supabase CLI (`npm i -D supabase`, sudah ada di `devDependencies`)

## Mulai cepat (lokal)

```bash
npm install
npm run db:start      # nyalakan Supabase lokal (Docker)
npm run db:reset      # migrasi + seed dari nol
npm run dev           # http://localhost:3000
```

`.env.local` untuk lokal:

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
DATABASE_SSL=false
NEXT_PUBLIC_APP_URL=http://localhost:3000
AUTH_SECRET=ganti-dengan-string-acak-minimal-32-karakter
```

## Akun demo

| Peran     | `login_key`                        | Kata sandi    |
| --------- | ---------------------------------- | ------------- |
| Mahasiswa | `2210000001`                       | `composio123` |
| Juri      | `anindya.prameswari@example.com`   | `composio123` |
| Panitia   | `panitia1`                         | `composio123` |

`login_key` adalah NRP untuk mahasiswa, email (huruf kecil) untuk juri, dan
nama pengguna untuk panitia. Peran **tidak** disimpan — diturunkan dari FK yang
terisi pada `akun`.

## Struktur

```
app/
  actions/auth.ts        login & logout
  page.tsx               beranda publik
  katalog/               katalog cabang lomba
  login/                 form masuk
  peserta/               dasbor mahasiswa, daftar tim, pembayaran, submisi
  juri/                  antrean penilaian
  panitia/               ringkasan, verifikasi, babak, data master
  api/health/            health check DB
components/              header, footer, primitif UI
lib/
  db.ts                  pool, query, transaksi, pemetaan error
  auth.ts                sesi JWT, guard peran
  queries/               query per domain
supabase/
  migrations/            skema, akun, trigger, view, RLS
  seed.sql               data demo fiktif
  tests/constraints.sql  uji batasan (BR)
docs/database.md         dokumentasi skema
proxy.ts                 redirect berbasis cookie per peran
```

## Basis data

17 tabel: 16 tabel domain + `akun` sebagai tabel pendukung autentikasi.
Constraint dan trigger menegakkan aturan bisnis BR-01–BR-21 pada level basis
data, bukan hanya di aplikasi. Lihat `docs/database.md`.

View: `v_sisa_kuota`, `v_peringkat_soal`, `v_peringkat_juri`,
`v_tim_terdaftar`, `v_pemasukan_edisi`, `v_peserta_per_departemen`,
`v_statistik_submisi`.

## Uji batasan

```bash
docker exec -i supabase_db_fp_sbd_composio \
  psql -U postgres -d postgres -f /dev/stdin < supabase/tests/constraints.sql
```

## Deploy (Supabase hosted + Vercel)

Proyek hosted: `fp_sbd` (`vexbkaajlkmbpltcvawi`, ap-southeast-2).
Produksi: https://composio-gray.vercel.app

```bash
npm run db:push          # migrasi ke hosted
npm run db:seed-hosted   # data demo fiktif (sekali saja)
npm run db:check-hosted  # verifikasi view, akun, bcrypt, transaksi
```

Env Vercel (Production): `DATABASE_URL` (pooler `:6543` + `?pgbouncer=true`),
`DATABASE_SSL=true`, `AUTH_SECRET`.

```bash
npx vercel --prod
```

Untuk serverless gunakan koneksi pooler (`:6543`), bukan `:5432`.
