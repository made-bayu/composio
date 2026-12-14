# Laporan Implementasi — Composio

Platform kompetisi pemrograman CP (Competitive Programming) untuk siswa SMA.

| Item | Nilai |
|---|---|
| Nama sistem | Composio |
| Jenis | Aplikasi web full-stack |
| Basis data | PostgreSQL 17 (Supabase) |
| Framework | Next.js 16.5 (App Router) |
| Bahasa | TypeScript 5.9 |
| ORM / driver | `pg` 8.23 (query SQL langsung, tanpa ORM) |
| Autentikasi | JWT HS256 via `jose`, disimpan di cookie HttpOnly |
| Styling | Tailwind CSS 4.3 |
| Deployment | Vercel (production), Supabase (database) |

---

## 1. Latar Belakang dan Batasan Masalah

Composio adalah lomba CP dua babak untuk siswa/i SMA. Babak pertama **Penyisihan Online**, babak kedua **Final Offline**. Soal dikerjakan peserta di platform **TLX (tlx.toki.id)**, sedangkan Composio mengelola sisi administrasi: identitas peserta, biaya tiap babak, verifikasi pembayaran, dan rekap skor. Karena itu setiap peserta wajib memiliki `username_tlx` yang terdaftar di TLX — satu username untuk satu peserta, sehingga panitia bisa mencocokkan peserta dengan submisi di TLX tanpa menyimpan data submisi itu sendiri.

Batasan proyek yang ditetapkan:

1. Skema basis data **tepat enam entitas**: `PESERTA`, `TAHAP_LOMBA`, `PANITIA`, `PENDAFTARAN`, `PEMBAYARAN`, `HASIL`.
2. Normalisasi minimal **3NF**.
3. Atribut `peringkat` **tidak boleh disimpan** di tabel; harus dihitung saat query.
4. Orientasi profit: dua babak dengan biaya pendaftaran terpisah.
5. Sintaks SQL **PostgreSQL**.

Keputusan penting di poin 3: peringkat bergantung pada himpunan seluruh baris `HASIL` di satu tahap. Menyimpannya akan melanggar 3NF karena nilainya diturunkan dari baris lain (ketergantungan transitif). Karena itu peringkat dihitung dengan `DENSE_RANK()` di dalam view.

---

## 2. Arsitektur Sistem

### 2.1 Lapisan

```
┌──────────────────────────────────────────────┐
│ Browser (React 19, Server + Client Component)│
└───────────────┬──────────────────────────────┘
                │ HTTP
┌───────────────▼──────────────────────────────┐
│ Next.js 16 App Router                        │
│  ├─ Route handler / Server Action            │
│  ├─ Lapisan otorisasi (lib/auth.ts)          │
│  └─ Lapisan query (lib/queries/*.ts)         │
└───────────────┬──────────────────────────────┘
                │ SQL via driver `pg` (pool)
┌───────────────▼──────────────────────────────┐
│ PostgreSQL 17                                │
│  ├─ 6 tabel, constraint, trigger             │
│  ├─ 3 view, 3 function, 2 stored procedure   │
│  └─ Role: anon, authenticated (Supabase)     │
└──────────────────────────────────────────────┘
```

Next.js dipilih karena Server Component memungkinkan query database langsung di server tanpa membuat endpoint REST terpisah, sementara Server Action menangani mutasi (login, daftar tahap, verifikasi pembayaran) dengan validasi di sisi server.

### 2.2 Struktur Direktori

```
app/
├─ page.tsx                    Beranda publik
├─ login/page.tsx              Halaman masuk
├─ dasbor/page.tsx             Pengalihan ke dasbor sesuai role
├─ api/health/route.ts         Pemeriksaan kesehatan aplikasi
├─ peserta/
│  ├─ page.tsx                 Dasbor peserta
│  ├─ daftar/page.tsx          Pendaftaran tahap
│  └─ pembayaran/[id]/page.tsx Detail tagihan
└─ panitia/
   ├─ page.tsx                 Dasbor panitia
   ├─ pendaftaran/page.tsx
   ├─ pembayaran/page.tsx      Verifikasi pembayaran
   ├─ hasil/page.tsx           Input skor
   ├─ peserta/page.tsx
   ├─ tahap/page.tsx
   └─ laporan/page.tsx         Laporan agregat

components/
├─ site-header.tsx             Navigasi utama
├─ site-footer.tsx
├─ hero-carousel.tsx           Carousel dua babak
├─ panitia-nav.tsx             Menu dasbor panitia
├─ window-frame.tsx            Bingkai bergaya terminal
└─ ui.tsx                      Badge, Card, PageShell, StatTile

lib/
├─ auth.ts                     JWT, sesi, guard role
├─ roles.ts                    Helper role murni
├─ format.ts                   Format rupiah & tanggal
└─ queries/
   ├─ public.ts                Query publik
   ├─ peserta.ts               Query peserta
   └─ panitia.ts               Query panitia

supabase/migrations/
├─ 20261212000100_spec_reset.sql
├─ 20261212000200_spec_schema.sql
├─ 20261212000300_spec_views.sql
├─ 20261212000400_spec_routines.sql
├─ 20261212000500_spec_seed.sql
└─ 20261213000100_add_username_tlx.sql
```

---

## 3. Perancangan Basis Data

### 3.1 Bentuk Normal

Perancangan dimulai dari bentuk belum ternormalisasi dan dipecah bertahap.

**1NF** — setiap atribut bernilai atomik. Contoh pelanggaran yang dihindari: menyimpan daftar sekolah sebagai teks berkoma di satu kolom `peserta`. Atribut `no_telepon`, `asal_sekolah`, `username_tlx`, `biaya_pendaftaran` semuanya skalar.

**2NF** — tidak ada ketergantungan parsial pada kunci komposit. `PENDAFTARAN` memakai kunci tunggal `id_pendaftaran`, sehingga seluruh atribut bergantung penuh pada kunci.

**3NF** — tidak ada ketergantungan transitif. Beberapa contoh konkret:

| Data | Risiko redundansi | Solusi |
|---|---|---|
| Biaya pendaftaran | Disimpan juga di `PENDAFTARAN` → berubah saat panitia menaikkan biaya | Hanya di `TAHAP_LOMBA` |
| Status pembayaran | Disimpan di `PENDAFTARAN` **dan** `PEMBAYARAN` | Disimpan di `PEMBAYARAN`, disinkronkan trigger |
| Nama peserta | Duplikat di `HASIL` | `HASIL` hanya menyimpan `id_pendaftaran` dan `skor` |
| Username TLX | Disimpan juga di `PENDAFTARAN` atau `HASIL` | Hanya di `PESERTA`; `v_klasemen` mengambilnya lewat join |
| Peringkat | Diturunkan dari seluruh baris `HASIL` | Tidak disimpan; dihitung `DENSE_RANK()` |

Status pembayaran sengaja **di-denormalisasi terkendali**: nilainya disalin ke `PENDAFTARAN` agar query dasbor cepat, tetapi sumber kebenarannya tetap `PEMBAYARAN`, dan trigger yang menjamin keduanya tidak pernah berbeda. Ini contoh denormalisasi yang dijaga integritasnya, bukan pelanggaran 3NF.

### 3.2 Skema Enam Entitas

**PESERTA**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id_peserta` | serial PK | |
| `nama_peserta` | varchar | |
| `asal_sekolah` | varchar | asal SMA |
| `email` | varchar UNIQUE | |
| `no_telepon` | varchar | |
| `username_tlx` | varchar(30) UNIQUE CHECK | username akun TLX untuk mengerjakan lomba |
| `tanggal_daftar` | timestamptz | |

**TAHAP_LOMBA**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id_tahap` | serial PK | |
| `nama_tahap` | varchar | nama babak |
| `mode_pelaksanaan` | varchar CHECK | `Online` / `Offline` |
| `biaya_pendaftaran` | numeric CHECK ≥ 0 | sumber kebenaran biaya |
| `kuota_lolos` | integer CHECK ≥ 0 | peserta yang maju ke babak berikut |
| `tanggal_mulai` | date | |
| `tanggal_selesai` | date CHECK ≥ mulai | |

**PANITIA**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id_panitia` | serial PK | |
| `nama_panitia` | varchar | |
| `divisi` | varchar | bidang kerja, mis. Acara / Keuangan / Sistem Informasi |
| `jabatan` | varchar | |
| `kontak` | varchar UNIQUE | surel panitia |

**PENDAFTARAN**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id_pendaftaran` | serial PK | |
| `id_peserta` | FK → PESERTA, ON DELETE CASCADE | |
| `id_tahap` | FK → TAHAP_LOMBA, ON DELETE RESTRICT | |
| `tanggal_registrasi` | timestamptz | |
| `status_pendaftaran` | varchar CHECK | `Menunggu Pembayaran` / `Terdaftar` / `Ditolak` |

Constraint `UNIQUE (id_peserta, id_tahap)` memastikan satu peserta hanya terdaftar sekali pada satu tahap.

**PEMBAYARAN**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id_pembayaran` | serial PK | |
| `id_pendaftaran` | FK → PENDAFTARAN, ON DELETE CASCADE | |
| `id_panitia` | FK → PANITIA, ON DELETE SET NULL | verifikator; kosong selama `Pending` |
| `jumlah_bayar` | numeric(12,2) CHECK > 0 | |
| `metode_pembayaran` | varchar CHECK | `transfer` / `e-wallet` / `virtual-account` |
| `status_verifikasi` | varchar CHECK | `Pending` / `Lunas` / `Ditolak` |
| `tanggal_bayar` | timestamptz | |

**HASIL**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id_hasil` | serial PK | |
| `id_pendaftaran` | FK → PENDAFTARAN, UNIQUE | |
| `id_panitia` | FK → PANITIA, ON DELETE RESTRICT | panitia yang menginput skor |
| `skor` | numeric(5,2) CHECK 0–100 | |
| `waktu_input` | timestamptz | penentu peringkat bila skor seri |

Tabel `HASIL` sengaja **tidak** memiliki kolom `peringkat`.

**Tabel Pendukung: `AKUN`**

Enam entitas di atas tidak menyimpan kredensial. Kebutuhan login ditangani satu tabel pendukung di luar enam entitas:

| Kolom | Tipe | Keterangan |
|---|---|---|
| `akun_id` | serial PK | |
| `login_key` | varchar UNIQUE | email peserta atau nama pengguna panitia |
| `password_hash` | varchar | bcrypt |
| `peserta_id` | FK → PESERTA, UNIQUE, NULL | |
| `panitia_id` | FK → PANITIA, UNIQUE, NULL | |
| `is_active` | boolean | |
| `last_login` | timestamptz | |
| `created_at` | timestamptz | |

Constraint `akun_satu_aktor` memastikan tepat satu dari `peserta_id` / `panitia_id` terisi. Tabel ini dipisahkan karena kredensial bukan atribut peserta maupun panitia: satu peserta punya tepat satu akun, dan role diturunkan dari kolom mana yang terisi — bukan disimpan sebagai kolom `role`. Dengan begitu batasan "enam entitas" tetap terjaga dan tidak ada atribut turunan yang tersimpan.

### 3.3 Diagram Relasi

```
                    PANITIA
                       │
        ┌──────────────┴──────────────┐
        │ N:1                         │ N:1
        │ (SET NULL)                  │ (RESTRICT)
   PEMBAYARAN                       HASIL
        │ 1:N                         │ 1:1
        └──────────────┬──────────────┘
                       │
PESERTA ──1:N──> PENDAFTARAN <──N:1── TAHAP_LOMBA
```

PANITIA tidak memiliki relasi langsung ke PENDAFTARAN; keterkaitannya hanya lewat
`PEMBAYARAN.id_panitia` (siapa memverifikasi) dan `HASIL.id_panitia` (siapa
menginput skor). Kedua kunci itu berbeda perilaku saat panitia dihapus: verifikator
pembayaran dikosongkan (`SET NULL`) agar data keuangan tidak ikut hilang, sedangkan
panitia yang sudah menginput skor tidak boleh dihapus (`RESTRICT`) karena skor
merupakan bagian dari hasil lomba. Penghapusan baris PENDAFTARAN berantai ke
`PEMBAYARAN` dan `HASIL` (`CASCADE`).

### 3.4 Integritas Data di Tingkat Basis Data

Aturan bisnis ditegakkan di database, bukan hanya di aplikasi, sehingga tetap berlaku walau ada klien lain.

**Fungsi**

| Nama | Fungsi |
|---|---|
| `fn_status_lunas(id_pendaftaran)` | TRUE bila pendaftaran punya pembayaran `Lunas` |
| `fn_total_pendapatan_tahap(id_tahap)` | Omzet terverifikasi satu tahap |
| `fn_pembayaran_sinkron_status()` | Trigger: status pembayaran → status pendaftaran |
| `fn_hasil_validasi()` | Trigger: tolak skor bila belum lunas/terdaftar |

**Trigger**

| Nama | Waktu | Tugas |
|---|---|---|
| `trg_pembayaran_sinkron_status` | setelah INSERT/UPDATE `PEMBAYARAN` | Set `PENDAFTARAN.status_pendaftaran` = `Terdaftar` saat `Lunas`, `Ditolak` saat `Ditolak`, `Menunggu Pembayaran` saat `Pending` |
| `trg_hasil_validasi` | sebelum INSERT/UPDATE `HASIL` | Tolak bila pendaftaran belum `Lunas` + `Terdaftar` |

**Stored Procedure**

| Nama | Parameter | Tugas |
|---|---|---|
| `sp_daftar_tahap` | `(id_peserta, id_tahap, OUT id_pendaftaran)` | Validasi duplikat, tanggal buka, kelolosan; buat `PENDAFTARAN` + tagihan `Pending` |
| `sp_verifikasi_pembayaran` | `(id_pembayaran, id_panitia, status)` | Ubah status pembayaran, catat verifikator; trigger menyinkronkan pendaftaran |

`sp_daftar_tahap` menjaga empat aturan sekaligus dalam satu transaksi: peserta tidak boleh mendaftar dua kali pada tahap yang sama, pendaftaran hanya saat periode buka, peserta harus lolos kuota babak sebelumnya untuk babak berikutnya, dan tagihan otomatis dibuat bersamaan.

### 3.5 View

**`v_klasemen`** — klasemen per tahap dengan peringkat dihitung, bukan disimpan:

```sql
CREATE OR REPLACE VIEW v_klasemen AS
SELECT
  p.id_pendaftaran,
  p.id_tahap,
  ps.nama_peserta,
  ps.username_tlx,
  h.skor,
  DENSE_RANK() OVER (
    PARTITION BY p.id_tahap
    ORDER BY h.skor DESC, h.waktu_input ASC
  ) AS peringkat
FROM hasil h
JOIN pendaftaran p ON p.id_pendaftaran = h.id_pendaftaran
JOIN peserta     ps ON ps.id_peserta     = p.id_peserta;
```

`DENSE_RANK()` dipilih, bukan `ROW_NUMBER()`, supaya peserta dengan skor identik memperoleh peringkat yang sama — sesuai aturan lomba bahwa seri skor diselesaikan oleh waktu input sebagai pengurut tambahan, bukan dengan memaksa peringkat berbeda.

**`v_tahap_ringkas`** — jumlah pendaftar dan terdaftar per tahap.

**`v_laporan_keuangan`** — rekap omzet per tahap.

---

## 4. Implementasi Aplikasi

### 4.1 Autentikasi dan Otorisasi

Sesi memakai JWT bertanda tangan HS256, disimpan di cookie bernama `composio_session` dengan `HttpOnly`, sehingga token tidak dapat dibaca dari JavaScript di browser.

Alur login:

1. Server Action memvalidasi kombinasi identitas dan kata sandi.
2. Menandatangani JWT berisi `role`, `loginKey`, `displayName`, `pesertaId`, `panitiaId`, `exp` (1 jam).
3. Menetapkan cookie.
4. Mengarahkan ke `homeFor(role)`.

Otorisasi dilakukan di dua tempat:

- **Guard halaman** — `requireRole("peserta")` / `requireRole("panitia")` di setiap halaman terproteksi. Bila role tidak cocok, pengguna diarahkan ke dasbor miliknya sendiri; bila tidak ada sesi, ke `/login?next=...`.
- **Guard action** — setiap Server Action memanggil ulang `requireRole`, sehingga request yang dipalsukan tetap gagal.

Hasil pengujian guard yang tercatat:

| Kondisi | Hasil yang diharapkan | Hasil |
|---|---|---|
| Tanpa cookie → `/panitia` | 307 ke `/login?next=%2Fpanitia` | sesuai |
| Tanpa cookie → `/peserta` | 307 ke `/login?next=%2Fpeserta` | sesuai |
| Cookie peserta → `/panitia` | 307 ke `/peserta` | sesuai |
| Cookie panitia → `/peserta` | 307 ke `/panitia` | sesuai |
| Cookie rusak → `/panitia` | 307 ke `/login` | sesuai |

### 4.2 Alur Peserta

```
Login → Dasbor → Daftar Tahap → (sp_daftar_tahap) → Tagihan Pending → Bayar → Panitia verifikasi → Terdaftar → Kerjakan soal di TLX
```

Username TLX peserta ditampilkan pada dasbor peserta dan pada tabel klasemen panitia. Panitia memakai kolom itu untuk mencocokkan peserta dengan akun TLX yang mengumpulkan submisi, sehingga tidak perlu menyimpan data submisi di dalam basis data Composio.

Pada halaman **Daftar Tahap**, setiap babak ditampilkan dengan status yang dapat dibaca langsung: `Terbuka`, `Sudah terdaftar`, `Pendaftaran ditutup`, atau `Belum lolos (peringkat N di luar kuota)`. Peserta hanya bisa mendaftar pada babak yang benar-benar terbuka.

Sistem juga memuat aturan yang mudah terlewat:

- **Konfirmasi keluar kontekstual** — tombol kembali ke dasbor meminta konfirmasi *hanya* ketika peserta belum mendaftar apa pun. Setelah ada pendaftaran, halaman itu hanya papan status, sehingga tautan langsung berpindah tanpa pertanyaan yang menyesatkan ("Yakin keluar? belum daftar") padahal peserta sudah terdaftar dua tahap. Ini mencerminkan perbaikan atas celah logika yang ditemukan saat pengujian.
- **Keterjangkauan kontrol** — tombol keluar dibuat lebih besar (tinggi 40px, berbingkai, berikon) agar tidak terlewat.

### 4.3 Alur Panitia

Dasbor panitia memuat: ringkasan statistik, rekap keuangan per tahap, dan klasemen tiap babak. Menu yang tersedia: Pendaftaran, Pembayaran, Hasil, Peserta, Tahap, Laporan.

Fitur penting pada **Verifikasi Pembayaran**: panitia hanya mengubah status pembayaran. Perubahan status pendaftaran peserta sepenuhnya ditangani trigger, sehingga tidak mungkin terjadi ketidakcocokan akibat kelalaian operator.

Fitur penting pada **Input Skor**: form menolak penyimpanan bila peserta belum lunas. Penolakan terjadi di tingkat database melalui `trg_hasil_validasi`, bukan hanya validasi tampilan.

Seluruh teks antarmuka panitia sengaja ditulis dalam bahasa operasional, bukan istilah teknis basis data. Istilah seperti `LEFT JOIN`, `DENSE_RANK()`, `v_tahap_ringkas`, dan `3NF` dihapus dari antarmuka karena tidak relevan bagi pengguna dan menimbulkan kesan tidak profesional.

### 4.4 Halaman Publik

- **Beranda** — hero, carousel dua babak, alur pendaftaran, FAQ, dan statistik publik (jumlah peserta, jumlah sekolah, jumlah finalis). Statistik omzet sebelumnya ditampilkan di sini dan **dihapus** karena membocorkan data bisnis internal ke publik. Alur yang dijelaskan juga menyebut pengerjaan soal di **TLX**, agar calon peserta tahu mereka perlu punya akun TLX sebelum mendaftar.
- **Penyederhanaan navigasi** — halaman `/tahap` dan bagian "Tahap Lomba" di Beranda dihapus. Informasi babak (nama, biaya, kuota lolos, jumlah pendaftar) sudah tersedia di carousel dan halaman dasbor peserta, sehingga duplikasinya hanya menambah panjang Beranda dan satu rute tambahan untuk dipelihara. Navigasi publik kini cukup: Beranda dan Masuk/Dasbor.

Keputusan ini konsisten dengan prinsip antarmuka tunggal: satu sumber informasi untuk satu kebutuhan. Detail babak untuk peserta yang sudah masuk disajikan di halaman Daftar Tahap, yang sekaligus menampilkan status kelolosan per peserta — informasi yang tidak mungkin ditampilkan di halaman publik.

### 4.5 Lapisan Query

Semua query ditulis sebagai SQL eksplisit di `lib/queries/*.ts` tanpa ORM. Alasannya pedagogis dan praktis: proyek ini mengevaluasi kemampuan SQL (join, agregasi, view, stored procedure), dan ORM akan menyembunyikan bagian yang justru dinilai.

Contoh query yang merepresentasikan kemampuan tersebut:

- `LEFT JOIN` berlapis untuk menampilkan peserta beserta keikutsertaan dan status pembayarannya.- `JOIN` lima tabel untuk rekap pendaftaran lengkap.
- Agregasi `GROUP BY` dengan `FILTER` untuk rekap keuangan per status.
- Query terhadap view `v_klasemen` dan `v_tahap_ringkas`.

### 4.6 Antarmuka dan Desain

Desain memakai satu sistem konsisten: latar `pine` gelap, aksen `mint`, komponen berbingkai menyerupai jendela aplikasi (`WindowFrame`) untuk menyatukan kartu, tabel, dan panel. Logo CP dipertahankan pada header.

Animasi latar grid dirancang khusus agar tidak mengganggu performa:

- Elemen bergerak dengan `transform`, **bukan** `background-position`. Animasi posisi latar memaksa browser melakukan resampling setiap frame dan menimbulkan *banding* pada GPU ponsel.
- Gradient dibuat lebar penuh dengan inti terang di tengah dan ekor transparan di kedua ujung, sehingga tidak muncul garis tepi keras.
- Band dikunci agar sepenuhnya keluar layar di kedua ujung sebelum siklus berulang, menghindari lompatan mendadak.
- Animasi dinonaktifkan saat `prefers-reduced-motion: reduce` aktif.
- Band dipotong di dalam lapisan grid itu sendiri (`overflow: hidden` pada elemen `.bg-grid-tiles`). `overflow-x: clip` pada `html`/`body` tidak cukup: area gulir tetap melebar mengikuti pseudo-element yang bergeser, sehingga halaman masih bisa digeser ke samping saat animasi berjalan.

Karena anchor antarbagian tidak lagi dipakai di Beranda, tidak ada lagi JavaScript navigasi khusus; tautan yang tersisa memakai perilaku bawaan browser.

### 4.7 Responsivitas

Breakpoint diuji pada dua ukuran utama: desktop 1280px dan ponsel 375px. Pengujian dilakukan dengan mengukur posisi nyata elemen, bukan hanya melihat tampilan, karena perbedaan lebar dan lebar scrollbar sempat membuat animasi tersisa sebagian di tepi layar.

---

## 5. Pengujian

### 5.1 Pengujian Constraint

Sembilan skenario penolakan diuji pada database lokal **dan** database hosted, dengan hasil identik:

1. Insert `TAHAP_LOMBA` dengan `biaya_pendaftaran` negatif → ditolak.
2. Insert `TAHAP_LOMBA` dengan `kuota_lolos` = 0 → ditolak.
3. Insert `TAHAP_LOMBA` dengan `tanggal_selesai` < `tanggal_mulai` → ditolak.
4. Insert `PENDAFTARAN` duplikat (`id_peserta`, `id_tahap` sama) → ditolak.
5. Insert `HASIL` dengan skor di luar 0–100 → ditolak.
6. Insert `HASIL` untuk pendaftaran belum lunas → ditolak trigger.
7. Hapus `PESERTA` yang masih punya `PENDAFTARAN` → ditolak (FK RESTRICT).
8. Insert `PESERTA` dengan `username_tlx` yang sudah dipakai → ditolak (UNIQUE).
9. Insert `PESERTA` dengan `username_tlx` berisi spasi atau huruf besar → ditolak (`CHECK`).

### 5.2 Pengujian Stored Procedure

`sp_daftar_tahap` diuji dengan empat kondisi penolakan dan satu jalur normal:

| Skenario | Hasil |
|---|---|
| Mendaftar dua kali pada tahap yang sama | ditolak |
| Mendaftar saat periode belum buka | ditolak |
| Mendaftar babak Final tanpa lolos kuota | ditolak |
| Mendaftar pada peserta tak dikenal | ditolak |
| Jalur normal | `PENDAFTARAN` + `PEMBAYARAN` Pending terbentuk |

`sp_verifikasi_pembayaran` diuji beserta efek trigger: status pembayaran berubah menjadi `Lunas`, dan status pendaftaran ikut berubah menjadi `Terdaftar`.

### 5.3 Pengujian Transaksi

- `COMMIT` menyimpan perubahan secara utuh.
- `ROLLBACK` membatalkan seluruh perubahan tanpa sisa.
- `ON DELETE CASCADE` pada `PEMBAYARAN` bekerja: menghapus pendaftaran menghapus pembayarannya.

### 5.4 Pengujian Aplikasi

- `tsc --noEmit` bersih.
- `npm run build` selesai tanpa error.
- Seluruh rute publik dan dasbor diuji, semuanya merespons 200 untuk pengguna berhak.
- 5 rute terproteksi merespons 307 untuk pengguna tanpa hak (lihat tabel di 4.1).
- Verifikasi production: `/`, `/login`, `/api/health` → 200; `/panitia` dan `/peserta` → 307; `/tahap` → 404 (rute dihapus).

### 5.5 Temuan dan Perbaikan Selama Pengujian

| Temuan | Penyebab | Perbaikan |
|---|---|---|
| Grid latar tidak terlihat sama sekali | Lapisan grid tertutup penuh oleh wrapper konten | Lapisan diberi `-z-10` di dalam `isolation: isolate` |
| Animasi berhenti mendadak | Keyframe tidak punya fase istirahat; posisi melompat | Fase diam 38% siklus, seluruh band di luar layar |
| Garis tepi keras pada animasi | Gradient terpotong di dalam viewport | Gradient lebar penuh dengan ekor transparan di kedua ujung |
| Sisa 6px band di desktop | `100vw` termasuk lebar scrollbar, elemen tidak | Jarak tempuh memakai persentase lebar elemen sendiri dengan margin |
| Halaman bisa digeser ke kanan saat animasi | Pseudo-element bergeser melewati tepi tanpa klip | `overflow: hidden` pada elemen grid |
| Pita kosong di bawah form masuk | `main` meregang (`flex: 1 1 0%`) tetapi `PageShell` setinggi konten saja, selisih 87px | `main` dijadikan flex column dan `PageShell` diberi `flex-1` |
| Pesan konfirmasi keluar tidak sesuai konteks | Teks "belum mendaftar" muncul juga bagi peserta yang sudah terdaftar dua tahap | Konfirmasi hanya muncul bila belum ada pendaftaran |
| Baris tersisa setelah hapus data uji | Data uji tidak bersih di database hosted | Dihapus dengan `DELETE` bermuatan kondisi lengkap |

---

## 6. Kesimpulan dan Saran

### 6.1 Kesimpulan

1. Skema memenuhi batasan enam entitas dan 3NF. Peringkat tidak disimpan, melainkan dihitung dengan `DENSE_RANK()` pada view `v_klasemen`.
2. Aturan bisnis yang kritis ditegakkan di database melalui trigger dan stored procedure, sehingga tidak bergantung pada kedisiplinan pemanggil aplikasi.
3. Aplikasi memiliki dua peran dengan wewenang terpisah yang dijaga di sisi server, bukan hanya disembunyikan di antarmuka.
4. Seluruh query ditulis sebagai SQL eksplisit, mencakup join, agregasi, view, function, trigger, dan stored procedure.

### 6.2 Keterbatasan

1. Kata sandi awal peserta dibuat seragam dan tidak ada alur ubah kata sandi mandiri.
2. Bukti pembayaran hanya berupa status yang diisi panitia; tidak ada unggahan berkas bukti transfer.
3. Tidak ada paginasi pada tabel panitia; seluruh baris dimuat sekaligus.
4. Sesi memakai JWT stateless sehingga logout tidak membatalkan token di server sebelum kedaluwarsa.

### 6.3 Saran Pengembangan

1. Unggah bukti transfer dan penyimpanan berkas pada object storage.
2. Hashing kata sandi dengan algoritma khusus (Argon2id atau bcrypt) beserta alur reset.
3. Paginasi dan pencarian pada tabel panitia.
4. Ekspor laporan ke PDF/Excel langsung dari halaman Laporan.
5. Notifikasi surel otomatis saat pembayaran diverifikasi.

---

## Lampiran A — Ringkasan Objek Database

| Jenis | Nama | Keterangan |
|---|---|---|
| Tabel | `peserta` | Data siswa |
| Tabel | `tahap_lomba` | Data babak dan biaya |
| Tabel | `panitia` | Data pengelola |
| Tabel | `pendaftaran` | Relasi peserta–tahap |
| Tabel | `pembayaran` | Tagihan dan status |
| Tabel | `hasil` | Skor peserta |
| View | `v_klasemen` | Peringkat via `DENSE_RANK()` |
| View | `v_tahap_ringkas` | Statistik pendaftar per tahap |
| View | `v_laporan_keuangan` | Rekap omzet per tahap |
| Function | `fn_status_lunas` | Cek kelunasan |
| Function | `fn_total_pendapatan_tahap` | Omzet satu tahap |
| Function | `fn_pembayaran_sinkron_status` | Trigger sinkronisasi status |
| Function | `fn_hasil_validasi` | Trigger validasi skor |
| Procedure | `sp_daftar_tahap` | Pendaftaran + tagihan |
| Procedure | `sp_verifikasi_pembayaran` | Verifikasi pembayaran |

## Lampiran B — Akun Demo

| Peran | Identitas | Kata sandi |
|---|---|---|
| Peserta | `anindya.prameswari@example.com` | `composio123` |
| Panitia | `panitia1` / `panitia2` / `panitia3` | `composio123` |

Username TLX akun demo (hanya data contoh, tidak dipakai untuk login):

| Peserta | `username_tlx` |
|---|---|
| Anindya Prameswari | `anindya_pr` |
| Bagas Prakoso | `bagas.prakoso` |
| Citra Maharani | `citra_mhr` |
| Dimas Saputra | `dimassptr` |
| Elina Kusuma | `elina.kusuma` |
| Fajar Ramadhan | `fajar.rmd` |
| Gita Larasati | `gita_lrs` |
| Harya Wibowo | `haryawbw` |
| Intan Permata | `intan.permata` |
| Joko Santoso | `jokosantoso` |

## Lampiran C — Environment

| Variabel | Fungsi |
|---|---|
| `DATABASE_URL` | String koneksi PostgreSQL |
| `DATABASE_SSL` | `true` untuk Supabase hosted |
| `AUTH_SECRET` | Kunci penandatanganan JWT |

**Catatan penyusunan:** `composio_sql_changes.md` dan `composio_report_mods.md` yang lama masih menggambarkan model 17 tabel dan **tidak lagi berlaku**. Dokumen ini mengacu pada model enam entitas.
