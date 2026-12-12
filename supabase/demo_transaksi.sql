-- ============================================================================
-- Demo transaksi: COMMIT dan ROLLBACK pada proses bisnis kritis.
-- Jalankan di SQL Editor / psql. Skrip ini TIDAK dijalankan otomatis oleh
-- migrasi; gunakan saat presentasi atau pengambilan bukti untuk laporan.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. COMMIT — verifikasi pembayaran dipertahankan.
--    Trigger trg_pembayaran_sinkron_status ikut mengubah status pendaftaran.
-- ----------------------------------------------------------------------------
begin;

select status_verifikasi, id_panitia
  from pembayaran
 where id_pembayaran = 16;

call sp_verifikasi_pembayaran(16, 1, 'Lunas');

select pd.status_pendaftaran
  from pendaftaran pd
  join pembayaran p on p.id_pendaftaran = pd.id_pendaftaran
 where p.id_pembayaran = 16;

commit;

-- Setelah COMMIT, baris di atas tetap Lunas / Terdaftar.
select p.status_verifikasi, pd.status_pendaftaran
  from pembayaran p
  join pendaftaran pd on pd.id_pendaftaran = p.id_pendaftaran
 where p.id_pembayaran = 16;

-- ----------------------------------------------------------------------------
-- 2. ROLLBACK — percobaan yang dibatalkan tidak meninggalkan perubahan.
-- ----------------------------------------------------------------------------
begin;

call sp_verifikasi_pembayaran(16, 1, 'Ditolak');

-- Di dalam transaksi, status sudah berubah menjadi Ditolak.
select pd.status_pendaftaran
  from pendaftaran pd
  join pembayaran p on p.id_pendaftaran = pd.id_pendaftaran
 where p.id_pembayaran = 16;

rollback;

-- Setelah ROLLBACK, status kembali seperti hasil COMMIT di atas.
select p.status_verifikasi, pd.status_pendaftaran
  from pembayaran p
  join pendaftaran pd on pd.id_pendaftaran = p.id_pendaftaran
 where p.id_pembayaran = 16;

-- ----------------------------------------------------------------------------
-- 3. Contoh COMMIT untuk pendaftaran tahap (sp_daftar_tahap).
--    Ganti :id_peserta dengan peserta yang belum terdaftar pada tahap 1.
--    Prosedur juga membuat tagihan Pending sebesar biaya tahap.
-- ----------------------------------------------------------------------------
-- begin;
-- call sp_daftar_tahap(:id_peserta, 1, null);
-- commit;

-- ----------------------------------------------------------------------------
-- 4. Contoh ROLLBACK untuk pendaftaran ganda (constraint UNIQUE menolak).
--    Transaksi dibatalkan seluruhnya sehingga tidak ada baris tersisa.
-- ----------------------------------------------------------------------------
-- begin;
-- call sp_daftar_tahap(1, 1, null);  -- peserta 1 sudah terdaftar -> error
-- rollback;
