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
-- Ringkasan tahap untuk halaman publik (/tahap dan carousel Beranda).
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
