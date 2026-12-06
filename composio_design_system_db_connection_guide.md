# Composio — Design System & Database Connection Guide

Reference specification for local development of **Composio (Compete. Compose. Commit.)**, aligned with the 16-table PostgreSQL schema and the Coolors forest-to-mint palette.

---

## 1. Color Theme

### Core Palette (Forest-to-Mint)
- **Deep Pine (`#081C15`)** — `--pine` / `bg-pine`, `text-pine`
  - Primary ink/text on light surfaces, Hero background, Dark Leaderboard canvas, active tab pills.
- **Forest Surface (`#1B4332`)** — `--forest` / `bg-forest`, `text-forest`
  - Cards inside dark sections, Panitia/Admin sidebar background, strong accent text.
- **Hunter Border / Muted (`#2D6A4F`)** — `--hunter` / `border-hunter`, `text-hunter`
  - Secondary text, muted labels, subtle borders on dark surfaces.
- **Emerald Action (`#40916C`)** — `--emerald-action` / `bg-emeraldAction`
  - Primary CTA buttons (*Daftar Tim*, *Verifikasi*, *Kirim Submisi*, *Simpan Skor*).
- **Mint Highlight (`#52B788`)** — `--mint` / `bg-mint`, `text-mint`
  - Active indicators, quota progress bar fill, focus rings, `LIVE` badges.
- **Soft Mint (`#74C69D`)** — `text-softMint`
  - Subtle secondary text on dark pine/forest surfaces.
- **Pale Sage (`#B7E4C7`)** — `--pale-sage` / `border-paleSage`
  - Primary `1px` structural borders for cards, tables, inputs, and dividers.
- **Mist Paper (`#D8F3DC`)** — `--mist` / `bg-mist`
  - Table row hover states, programming language chips, positive status badge backgrounds (`AC`, `lolos`, `terverifikasi`).
- **Crisp Canvas (`#F7FBF8`)** — `--crisp` / `bg-crisp`
  - Global page background and subtle table/card header tint.

### Restrained Semantic Colors (Status & Verdicts)
- **Muted Amber (`#B45309` text / `#FEF3C7` bg)** — `menunggu`, `pending`, `TLE`, `berjalan`, `gold`
- **Terracotta Red (`#B93815` text / `#FDECE8` bg)** — `ditolak`, `gugur`, `WA`, `RE`, `CE`, PostgreSQL constraint error toasts

---

## 2. Design Style & UI Rules

- **Visual Direction:** Editorial Botanical-Technical — clean light workspaces for dense competition data, paired with high-contrast Deep Pine (`#081C15`) hero and live scoreboard zones.
- **Typography:**
  - **Display & Headings:** `Bricolage Grotesque` (weights `500`, `600`, `700`)
  - **Body & UI Controls:** `Plus Jakarta Sans` (weights `400`, `500`, `600`, `700`)
  - **Structured Data:** `JetBrains Mono` (`font-variant-numeric: tabular-nums`) — strictly for 10-digit `nrp`, `kode_soal`, timestamps, currency (`Rp`), SQL previews, and verdict badges.
- **Geometry & Elevation:**
  - Consistent `8px` border radius (`rounded-ui`) for containers, buttons, and inputs.
  - Flat, crisp `1px solid #B7E4C7` borders instead of heavy drop shadows.
- **Logo Integration:**
  - Use the **Icon-Only** modular geometric "C" mark in the top navbar (`36px × 36px` container) and favicon.
  - Use the **Full Lockup** ("C" + *COMPOSIO* + *COMPETE. COMPOSE. COMMIT.*) on the Hero section, login/splash screens, or printed sponsor reports.

---

## 3. Local Work & Database Connection Roadmap

The base prototype (`composio_prototype.html`) stores mock data in a single `const DB = { ... }` object whose keys and columns match your 16 PostgreSQL tables 1:1 (`departemen`, `mahasiswa`, `edisi`, `cabang_lomba`, `tim`, `anggota_tim`, `pembayaran`, `tahap`, `partisipasi_tahap`, `bahasa_pemrograman`, `cabang_bahasa`, `submisi`, `juri`, `penilaian`, `sponsor`, `kontrak_sponsor`).

### Option A: Connect to Local PostgreSQL (Recommended for Full SQL Control)
1. **Database Setup:**
   - Create a local database (e.g., `createdb composio_db`).
   - Run your Tahap C SQL scripts in order: `01_ddl.sql` (tables & constraints) → `02_triggers_views.sql` (`BR-07`, `BR-08`, `BR-09`, `BR-11`, `BR-13`, `BR-16` views) → `03_seed.sql`.
2. **Thin Backend API (Node.js + Express + `pg`):**
   - Store credentials in `.env`:
     ```env
     DATABASE_URL=postgres://postgres:yourpassword@localhost:5432/composio_db
     PORT=3001
     ```
   - Expose REST endpoints per process:
     - `GET /api/cabang` (with live quota count `F-18`)
     - `GET /api/leaderboard?cabang_id=1&tahap_id=1` (queries `v_peringkat_soal` / `v_peringkat_proyek`)
     - `POST /api/tim` (wraps `INSERT INTO tim` + `INSERT INTO anggota_tim` in `BEGIN ... COMMIT` for `F-05`)
     - `POST /api/pembayaran` & `PATCH /api/pembayaran/:id` (`F-06`)
     - `POST /api/submisi` (`F-08`) & `POST /api/penilaian` (`F-09`)
     - `GET /api/laporan/pemasukan`, `/departemen`, `/submisi` (`F-15`–`F-17`)
3. **Frontend Swap:**
   - Replace direct `DB.table.push(...)` calls in `composio_prototype.html` with `async/await fetch('http://localhost:3001/api/...')`.

### Option B: Connect to Supabase (Fastest Setup, No Custom Backend Needed)
1. **Schema Setup:**
   - Create a Supabase project and paste your PostgreSQL DDL, Triggers, and Views directly into the **Supabase SQL Editor**.
2. **Client Setup:**
   - Load `@supabase/supabase-js` (via CDN in HTML or `npm install @supabase/supabase-js` in Vite/React):
     ```js
     const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
     ```
3. **Query Mapping:**
   - Read tables/views: `const { data, error } = await supabase.from('v_peringkat_soal').select('*').eq('tahap_id', 1);`
   - Transactional team registration (`F-05`): create a PostgreSQL RPC function `register_team(p_cabang_id, p_ketua_nrp, p_nama_tim, p_anggota_nrp[])` and call `supabase.rpc('register_team', { ... })`.

### Forwarding PostgreSQL Errors to the UI Toast
- When a `UNIQUE`, `CHECK`, or `TRIGGER` fails in PostgreSQL, return HTTP `400` or `409` with `{ code: err.code, message: err.message }`.
- Pass that directly into the prototype's `showToast(err.message, 'error', err.code)` so your demo visibly proves that rules like `BR-06`, `BR-08`, `BR-09`, `BR-11`, and `BR-13` are enforced at the database layer.