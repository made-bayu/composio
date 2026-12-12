-- Remove the legacy 16-table model so the database matches the final
-- 6-entity specification (solo CP event, two stages).
-- Views and triggers depend on these tables, hence CASCADE and explicit
-- drops for derived objects.

begin;

-- Derived objects from the legacy model
drop view if exists public.v_tim_terdaftar        cascade;
drop view if exists public.v_peringkat_juri       cascade;
drop view if exists public.v_peringkat_proyek     cascade;
drop view if exists public.v_peringkat_soal       cascade;
drop view if exists public.v_pemasukan_edisi      cascade;
drop view if exists public.v_rekap_pemasukan      cascade;
drop view if exists public.v_peserta_per_departemen cascade;
drop view if exists public.v_partisipasi_departemen cascade;
drop view if exists public.v_statistik_submisi    cascade;
drop view if exists public.v_sisa_kuota           cascade;

-- New objects (repeatable reset)
drop view  if exists public.v_klasemen          cascade;
drop view  if exists public.v_laporan_keuangan  cascade;
drop view  if exists public.v_tahap_ringkas     cascade;

drop table if exists public.hasil        cascade;
drop table if exists public.pembayaran   cascade;
drop table if exists public.pendaftaran  cascade;
drop table if exists public.peserta      cascade;
drop table if exists public.tahap_lomba  cascade;
drop table if exists public.panitia      cascade;
drop table if exists public.akun         cascade;

-- Legacy domain tables
drop table if exists public.kontrak_sponsor   cascade;
drop table if exists public.sponsor           cascade;
drop table if exists public.penilaian         cascade;
drop table if exists public.juri              cascade;
drop table if exists public.submisi           cascade;
drop table if exists public.cabang_bahasa     cascade;
drop table if exists public.bahasa_pemrograman cascade;
drop table if exists public.partisipasi_tahap cascade;
drop table if exists public.tahap             cascade;
drop table if exists public.anggota_tim       cascade;
drop table if exists public.tim               cascade;
drop table if exists public.cabang_lomba      cascade;
drop table if exists public.edisi             cascade;
drop table if exists public.mahasiswa         cascade;
drop table if exists public.departemen        cascade;

-- Legacy trigger functions (tables are gone, functions are not)
drop function if exists public.fn_tim_cek_pendaftaran()        cascade;
drop function if exists public.fn_anggota_satu_tim_per_cabang() cascade;
drop function if exists public.fn_tim_cabang_tetap()           cascade;
drop function if exists public.fn_anggota_cek_maks()           cascade;
drop function if exists public.fn_tim_cek_integritas(int)      cascade;
drop function if exists public.fn_trg_tim_integritas()         cascade;
drop function if exists public.fn_partisipasi_cek_urutan()     cascade;
drop function if exists public.fn_submisi_cek_bahasa()         cascade;
drop function if exists public.fn_akun_validasi_login_key()    cascade;
drop function if exists public.fn_juri_sinkron_login_key()     cascade;
drop function if exists public.fn_cek_kuota_dan_batas()        cascade;
drop function if exists public.fn_cek_ketua_anggota()          cascade;
drop function if exists public.fn_cek_jumlah_anggota()         cascade;
drop function if exists public.fn_cek_kelolosan()              cascade;
drop function if exists public.fn_cek_bahasa_submisi()         cascade;
drop function if exists public.fn_validasi_login_key()         cascade;
drop function if exists public.fn_sinkron_login_key_juri()     cascade;

commit;
