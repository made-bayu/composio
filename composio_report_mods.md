# Modifikasi Laporan Composio — Tabel `akun` dan Autentikasi

**Status:** Dokumen delta untuk Laporan Proyek Akhir Basis Data Tahap A–B  
**Ruang lingkup:** Perubahan rancangan basis data saja. Tidak termasuk mode demo, UI, deployment, atau implementasi Tahap C.  
**Prinsip:** 16 entitas domain tetap. `akun` adalah tabel pendukung autentikasi, sehingga PDM memuat 17 tabel.

---

## Cara pakai

- Sisipkan teks di bawah ke subbab yang disebutkan.
- Jangan menulis **“ganti `username` menjadi `login_key`”** — laporan awal tidak memiliki `username`.
- Jangan menulis **“hapus `role` dan `nama_tampilan`”** — atribut itu tidak pernah ada di laporan awal. Cukup jelaskan bahwa tabel `akun` sengaja tidak menyimpannya.
- BCNF tidak perlu subbab baru. Laporan berhenti di 3NF; satu kalimat opsional sudah cukup.
- Jangan masukkan `edisi.fase`, dua mode demo, login page, route guard, deployment, atau kode Tahap C ke laporan.

---

## Ringkasan modifikasi

| No | Lokasi | Modifikasi | Aksi |
|---:|---|---|---|
| 1 | 2.4 / Tabel 2.4.1 | BR-18 sampai BR-21 | Tambah 4 baris |
| 2 | 3.1 | 16 entitas domain + 1 tabel pendukung | Ganti kalimat |
| 3 | 3.3 | Catatan bahwa `akun` adalah tabel pendukung | Tambah 1 kalimat (opsional) |
| 4 | 3.4 / Gambar 3.2 | Entitas `akun` dan relasinya | Update ERD atau tambah gambar suplemen |
| 5 | 3.5 / Gambar 3.3 | Tabel `akun` pada PDM | Update PDM |
| 6 | 3.6 | Tabel 3.6.17 `akun` | Tambah tabel kamus data |
| 7 | 3.7 / Tabel 3.7.1 | Paragraf dan baris `akun` | Tambah |
| 8 | 3.8 / Tabel 3.8.1 | Dua foreign key `akun` | Tambah 2 baris |
| 9 | 2.3 | F-19 autentikasi | Opsional |
| 10 | 2.1 / Tabel 2.1.1 | Catatan akun panitia | Opsional, cukup satu kalimat |

---

## 1. Subbab 2.4 — Aturan Bisnis

**Aksi:** tambahkan empat baris berikut di akhir **Tabel 2.4.1 Aturan bisnis Sistem Composio**.

| Kode | Aturan Bisnis | Mekanisme Penegakan |
|---|---|---|
| BR-18 | Setiap akun terhubung ke tepat satu aktor: mahasiswa, juri, atau panitia. | CHECK `akun_satu_aktor` |
| BR-19 | `login_key` harus unik tanpa membedakan huruf besar/kecil. | UNIQUE INDEX pada `LOWER(login_key)` |
| BR-20 | Akun dengan `is_active = FALSE` tidak dapat login. | Pemeriksaan aplikasi dan kolom `is_active` |
| BR-21 | `login_key` mahasiswa/juri harus konsisten dengan NRP/email aktor. | Trigger validasi dan sinkronisasi |

**Catatan:** BR-18 sampai BR-21 adalah aturan pendukung autentikasi. Aturan ini tidak mengubah BR-01 sampai BR-17 dan tidak mengubah validasi kompetisi.

---

## 2. Subbab 3.1 — Pendekatan Perancangan

**Aksi:** ganti kalimat:

> Dari analisis kebutuhan diperoleh 16 entitas.

menjadi:

> Dari analisis kebutuhan diperoleh 16 entitas domain. Selain itu, ditambahkan satu tabel pendukung autentikasi, yaitu `akun`, sehingga PDM memuat 17 tabel. Tabel `akun` bukan entitas domain kompetisi dan tidak mengubah relasi antarentitas domain.

Jika subbab 3.1 menyebut “Pemeriksaan normalisasi hingga bentuk normal ketiga (3NF)”, tidak perlu diubah. Tabel `akun` dianalisis pada Subbab 3.7.

---

## 3. Subbab 3.3 — CDM

**Rekomendasi:** CDM tetap domain-only. Tambahkan satu kalimat setelah paragraf CDM:

> Tabel `akun` tidak dimasukkan sebagai entitas domain pada CDM karena berfungsi sebagai tabel pendukung autentikasi. Keberadaannya dijelaskan pada ERD, PDM, dan kamus data.

**Jika dosen meminta `akun` masuk ke CDM**, tambahkan dua baris berikut ke **Tabel 3.3.1 Relasi dan kardinalitas antarentitas**:

| Entitas A | Relasi | Entitas B | Kardinalitas | Implementasi |
|---|---|---|---|---|
| mahasiswa | memiliki | akun | 1 : 0..1 | `akun.mahasiswa_nrp` |
| juri | memiliki | akun | 1 : 0..1 | `akun.juri_id` |

Untuk panitia, cukup tambahkan catatan: panitia tidak memiliki entitas domain, sehingga akun panitia tidak memiliki foreign key ke tabel domain.

---

## 4. Subbab 3.4 — ERD

**Aksi:** tambahkan entitas `akun` ke **Gambar 3.2 Entity Relationship Diagram (ERD) Composio**.

Atribut `akun`:

- `akun_id` — PK
- `login_key` — UK, identifier login
- `password_hash`
- `mahasiswa_nrp` — FK ke `mahasiswa`, UK, nullable
- `juri_id` — FK ke `juri`, UK, nullable
- `is_active`
- `last_login`
- `created_at`

Relasi:

- `mahasiswa 1 — 0..1 akun`
- `juri 1 — 0..1 akun`
- `akun — panitia` hanya catatan; panitia tidak memiliki entitas domain
- Tidak ada relasi ke 16 tabel domain lainnya

**Jika menggambar ulang ERD terlalu berat:** pertahankan ERD domain yang ada, lalu tambahkan gambar suplemen setelah Gambar 3.2 dan rujuk dari Subbab 3.4. Nomor gambar disesuaikan dengan format laporan.

Referensi bentuk relasi:

```mermaid
erDiagram
    MAHASISWA ||--o| AKUN : memiliki
    JURI ||--o| AKUN : memiliki

    AKUN {
        int akun_id PK
        varchar login_key UK
        varchar password_hash
        char mahasiswa_nrp FK
        int juri_id FK
        boolean is_active
        timestamptz last_login
        timestamptz created_at
    }
```

---

## 5. Subbab 3.5 — PDM

**Aksi:** tambahkan tabel `akun` ke **Gambar 3.3 Physical Data Model (PDM) Composio**.

Tambahkan paragraf:

> PDM ditambah satu tabel pendukung autentikasi, yaitu `akun`. Tabel ini menghubungkan kredensial login ke `mahasiswa`, `juri`, atau panitia. Struktur kolom dan constraint-nya dijelaskan pada Tabel 3.6.17.

Tabel `akun` tidak menambah relasi antarentitas domain. Foreign key baru hanya berasal dari `akun` ke `mahasiswa(nrp)` dan `juri(juri_id)`.

---

## 6. Subbab 3.6 — Kamus Data

**Aksi:** tambahkan **Tabel 3.6.17 Tabel akun** setelah Tabel 3.6.16 Tabel kontrak_sponsor.

| Kolom | Tipe Data | Constraint | Keterangan |
|---|---|---|---|
| `akun_id` | SERIAL | PK | Identitas akun |
| `login_key` | VARCHAR(120) | NOT NULL, UNIQUE | Identifier login: NRP, email, atau handle panitia. Unik tanpa membedakan huruf besar/kecil melalui indeks `LOWER(login_key)` |
| `password_hash` | VARCHAR(255) | NOT NULL | Hash kata sandi (bcrypt/Argon2id), bukan teks asli |
| `mahasiswa_nrp` | CHAR(10) | FK, UNIQUE, NULL | Akun mahasiswa; NULL untuk juri dan panitia |
| `juri_id` | INT | FK, UNIQUE, NULL | Akun juri; NULL untuk mahasiswa dan panitia |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT TRUE | Status akun; akun nonaktif tidak dapat login |
| `last_login` | TIMESTAMPTZ | - | Waktu login terakhir |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Waktu pembuatan akun |
| `(akun_satu_aktor)` | CHECK | - | Memastikan akun hanya merujuk ke satu aktor: salah satu FK terisi, atau keduanya NULL untuk panitia |

Tambahkan catatan setelah tabel:

> `login_key` bukan kata sandi dan bukan nama tampilan. Ia adalah identifier publik yang digunakan untuk menemukan baris akun saat login. Rahasia autentikasi tetap berada pada `password_hash`.

Pemetaan nilai `login_key`:

| Peran | Nilai `login_key` | Contoh |
|---|---|---|
| Mahasiswa | NRP | `5054261003` |
| Juri | Email | `shintami@its.ac.id` |
| Panitia | Handle yang ditentukan panitia | `panitia1` |

---

## 7. Subbab 3.7 — Normalisasi

**Aksi 1:** tambahkan paragraf berikut setelah paragraf 3NF dan sebelum **Tabel 3.7.1**:

> Tabel `akun` memenuhi 3NF. Kunci kandidatnya adalah `akun_id`, `login_key`, `mahasiswa_nrp`, dan `juri_id`. Atribut non-kunci (`password_hash`, `is_active`, `last_login`, `created_at`) bergantung penuh pada kunci, dan tidak ada atribut non-kunci yang menentukan atribut non-kunci lain. Tabel ini tidak menyimpan `role` atau `nama_tampilan` karena `role` diturunkan dari foreign key yang terisi dan nama diturunkan dari join ke `mahasiswa` atau `juri`.

**Aksi 2:** tambahkan satu baris di akhir **Tabel 3.7.1 Dependensi fungsional dan bentuk normal setiap tabel**.

| Tabel | Dependensi Fungsional Utama | Bentuk Normal |
|---|---|---|
| `akun` | `akun_id → seluruh atribut; login_key kandidat kunci; mahasiswa_nrp dan juri_id unik` | 3NF |

**Aksi 3:** tambahkan catatan berikut setelah catatan `anggota_tim.cabang_id`:

> **Catatan mengenai `akun.login_key`.** Kolom `login_key` menyalin NRP untuk mahasiswa dan email untuk juri. Secara lintas tabel, ini merupakan denormalisasi terkendali, bukan pelanggaran 3NF di dalam `akun`. Justifikasi serupa digunakan pada `anggota_tim.cabang_id`. Nilai `login_key` dijaga oleh trigger: trigger validasi memastikan nilainya sesuai dengan NRP/email aktor, dan trigger sinkronisasi memperbarui nilainya ketika email juri berubah.

**Opsional — BCNF:** jika ingin menyebut BCNF, tambahkan satu kalimat:

> Karena setiap determinan pada tabel `akun` adalah kunci kandidat, tabel `akun` juga memenuhi BCNF.

Jangan membuat subbab BCNF baru.

---

## 8. Subbab 3.8 — Strategi Integritas Referensial

**Aksi:** tambahkan dua baris berikut ke **Tabel 3.8.1 Daftar foreign key dan aksi penghapusan**.

| Foreign Key | Merujuk ke | ON DELETE | Alasan |
|---|---|---|---|
| `akun.mahasiswa_nrp` | `mahasiswa` | CASCADE | Akun ikut terhapus bersama mahasiswa |
| `akun.juri_id` | `juri` | CASCADE | Akun ikut terhapus bersama juri |

Tambahkan catatan:

> `akun` adalah tabel dependen. Penggunaan CASCADE pada `akun` tidak mengubah kebijakan NO ACTION untuk `mahasiswa` dan `juri`; kedua tabel master tersebut tetap dilindungi oleh foreign key domain yang sudah ada. CASCADE hanya menghapus kredensial login, bukan data kompetisi.

---

## 9. Opsional — Subbab 2.3 Kebutuhan Fungsional

Tambahkan hanya jika autentikasi perlu tercatat sebagai kebutuhan fungsional:

| Kode | Kebutuhan Fungsional | Pengguna | Kategori |
|---|---|---|---|
| F-19 | Sistem dapat melakukan autentikasi pengguna berdasarkan `login_key` dan kata sandi serta membatasi akses sesuai peran | Semua pengguna | Proses Transaksi |

Jika rubrik tidak meminta, lewati bagian ini.

---

## 10. Opsional — Subbab 2.1 / Tabel 2.1.1

Satu kalimat yang bisa ditambahkan ke Subbab 2.1 atau setelah **Tabel 2.1.1 Kelompok pengguna sistem composio**:

> Panitia tidak memiliki entitas domain pada 16 tabel; akun panitia disimpan pada tabel pendukung `akun`.

Kalimat ini juga bisa diletakkan di Subbab 3.1, cukup pilih salah satu agar tidak berulang.

---

## 11. Jangan dimasukkan ke laporan

- `edisi.fase` dan dua mode demo — hanya untuk presentasi.
- Login page, route guard, dan pemisahan UI per peran.
- Pemisahan UI berdasarkan jenis lomba (soal vs proyek).
- XAMPP, Vercel, Supabase, dan deployment.
- DDL, trigger, view, seed, dan pengujian Tahap C.
- Subbab BCNF baru — satu kalimat opsional sudah cukup.
- Narasi “ganti `username`” atau “hapus `role`/`nama_tampilan`” — atribut tersebut tidak ada di laporan awal.

---

## 12. Checklist

- [ ] BR-18 sampai BR-21 ditambahkan ke Tabel 2.4.1.
- [ ] Subbab 3.1 menyebut 16 entitas domain + 1 tabel pendukung.
- [ ] `akun` ditambahkan ke ERD atau gambar suplemen.
- [ ] `akun` ditambahkan ke PDM.
- [ ] Tabel 3.6.17 `akun` ditambahkan.
- [ ] Paragraf dan baris `akun` ditambahkan ke Subbab 3.7 / Tabel 3.7.1.
- [ ] Dua FK `akun` ditambahkan ke Tabel 3.8.1.
- [ ] Tidak ada mode demo, UI, deployment, atau kode Tahap C di laporan.
- [ ] Tidak ada klaim “rename `username`” atau “remove `role`/`nama_tampilan`”.
