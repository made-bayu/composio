-- ============================================================================
-- Kumpulan query pelaporan (read-only) untuk laporan proyek akhir.
-- Semua query di bawah hanya membaca; aman dijalankan berulang kali.
-- Skema: peserta, tahap_lomba, panitia, pendaftaran, pembayaran, hasil.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- A. JOIN (3 query)
-- ----------------------------------------------------------------------------

-- A1. Detail pendaftaran: peserta + tahap + pembayaran terakhir.
select
  pd.id_pendaftaran,
  ps.nama_peserta,
  ps.asal_sekolah,
  tl.nama_tahap,
  pd.status_pendaftaran,
  p.status_verifikasi,
  p.metode_pembayaran,
  p.jumlah_bayar
from pendaftaran pd
join peserta ps     on ps.id_peserta = pd.id_peserta
join tahap_lomba tl on tl.id_tahap   = pd.id_tahap
left join lateral (
  select status_verifikasi, metode_pembayaran, jumlah_bayar
    from pembayaran
   where id_pendaftaran = pd.id_pendaftaran
   order by id_pembayaran desc
   limit 1
) p on true
order by tl.tanggal_mulai, ps.nama_peserta;

-- A2. Pembayaran beserta verifikator dan identitas peserta.
select
  p.id_pembayaran,
  ps.nama_peserta,
  tl.nama_tahap,
  p.jumlah_bayar,
  p.metode_pembayaran,
  p.status_verifikasi,
  pn.nama_panitia as verifikator,
  p.tanggal_bayar
from pembayaran p
join pendaftaran pd on pd.id_pendaftaran = p.id_pendaftaran
join peserta ps     on ps.id_peserta     = pd.id_peserta
join tahap_lomba tl on tl.id_tahap       = pd.id_tahap
left join panitia pn on pn.id_panitia    = p.id_panitia
order by p.id_pembayaran;

-- A3. Klasemen lengkap (view v_klasemen + tahap + peserta).
select
  k.nama_tahap,
  k.peringkat,
  k.nama_peserta,
  k.asal_sekolah,
  k.skor,
  tp.kuota_lolos,
  case when k.peringkat <= tp.kuota_lolos then 'Lolos' else 'Belum lolos' end as status
from v_klasemen k
join tahap_lomba tp on tp.id_tahap = k.id_tahap
order by k.id_tahap, k.peringkat;

-- ----------------------------------------------------------------------------
-- B. AGREGASI (2 query)
-- ----------------------------------------------------------------------------

-- B1. Rekap omzet per tahap; hanya pembayaran Lunas yang dihitung.
select
  tl.nama_tahap,
  count(distinct pd.id_pendaftaran) as jumlah_pendaftar,
  count(p.id_pembayaran) filter (where p.status_verifikasi = 'Lunas')   as lunas,
  count(p.id_pembayaran) filter (where p.status_verifikasi = 'Pending') as pending,
  count(p.id_pembayaran) filter (where p.status_verifikasi = 'Ditolak') as ditolak,
  coalesce(sum(p.jumlah_bayar) filter (where p.status_verifikasi = 'Lunas'), 0) as omzet_lunas
from tahap_lomba tl
left join pendaftaran pd on pd.id_tahap = tl.id_tahap
left join pembayaran  p  on p.id_pendaftaran = pd.id_pendaftaran
group by tl.id_tahap, tl.nama_tahap
order by tl.id_tahap;

-- B2. Sebaran peserta per asal sekolah.
select
  asal_sekolah,
  count(*) as jumlah_peserta
from peserta
group by asal_sekolah
order by jumlah_peserta desc, asal_sekolah;

-- ----------------------------------------------------------------------------
-- C. SUBQUERY (2 query)
-- ----------------------------------------------------------------------------

-- C1. Pendaftaran tanpa pembayaran Lunas (belum boleh diberi skor).
select
  ps.nama_peserta,
  tl.nama_tahap,
  pd.status_pendaftaran
from pendaftaran pd
join peserta ps     on ps.id_peserta = pd.id_peserta
join tahap_lomba tl on tl.id_tahap   = pd.id_tahap
where not exists (
  select 1
    from pembayaran p
   where p.id_pendaftaran = pd.id_pendaftaran
     and p.status_verifikasi = 'Lunas'
)
order by ps.nama_peserta;

-- C2. Peserta yang peringkatnya masuk kuota lolos Penyisihan tetapi belum
--     mendaftar Final Offline (kandidat untuk dihubungi panitia).
select
  k.nama_peserta,
  k.peringkat
from v_klasemen k
join tahap_lomba tp on tp.id_tahap = k.id_tahap
where tp.nama_tahap = 'Penyisihan Online'
  and k.peringkat <= tp.kuota_lolos
  and not exists (
    select 1
      from pendaftaran pd2
      join tahap_lomba tf on tf.id_tahap = pd2.id_tahap
     where pd2.id_peserta = k.id_peserta
       and tf.nama_tahap = 'Final Offline'
  )
order by k.peringkat;
