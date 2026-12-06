-- Cast count()/rank() results to int so the Node driver returns numbers instead
-- of bigint strings. Without this, `a + b` in JS concatenates ("03121").
-- Views are dropped and recreated because column types cannot be changed in place.

drop view if exists v_sisa_kuota;
drop view if exists v_peringkat_soal;
drop view if exists v_peringkat_proyek;
drop view if exists v_rekap_pemasukan;
drop view if exists v_partisipasi_departemen;
drop view if exists v_statistik_submisi;

create view v_sisa_kuota as
select
  c.cabang_id,
  c.edisi_id,
  c.nama_cabang,
  c.kategori,
  c.biaya_daftar,
  c.kuota_tim,
  c.min_anggota,
  c.maks_anggota,
  c.batas_daftar,
  count(t.tim_id)::int as terdaftar,
  greatest(c.kuota_tim - count(t.tim_id), 0)::int as sisa_kuota
from cabang_lomba c
left join tim t on t.cabang_id = c.cabang_id
group by c.cabang_id, c.edisi_id, c.nama_cabang, c.kategori, c.biaya_daftar,
         c.kuota_tim, c.min_anggota, c.maks_anggota, c.batas_daftar;

create view v_peringkat_soal as
with ac as (
  select
    s.partisipasi_id,
    count(distinct s.kode_soal)::int as jumlah_ac,
    max(s.waktu_submit) as waktu_terakhir
  from submisi s
  where s.verdict = 'AC'
  group by s.partisipasi_id
)
select
  pt.partisipasi_id,
  pt.tim_id,
  t.nama_tim,
  t.cabang_id,
  tb.nama_tahap,
  pt.status as status_babak,
  coalesce(ac.jumlah_ac, 0)::int as jumlah_ac,
  ac.waktu_terakhir,
  rank() over (
    partition by pt.tahap_id
    order by coalesce(ac.jumlah_ac, 0) desc, ac.waktu_terakhir asc nulls last
  )::int as peringkat
from partisipasi_tahap pt
join tim t on t.tim_id = pt.tim_id
join tahap tb on tb.tahap_id = pt.tahap_id
join cabang_lomba c on c.cabang_id = t.cabang_id
left join ac on ac.partisipasi_id = pt.partisipasi_id
where c.kategori in ('competitive_programming', 'ctf');

create view v_peringkat_proyek as
with skor as (
  select
    p.partisipasi_id,
    count(*)::int as jumlah_juri,
    round(avg(p.skor), 2) as rata_skor
  from penilaian p
  group by p.partisipasi_id
)
select
  pt.partisipasi_id,
  pt.tim_id,
  t.nama_tim,
  t.cabang_id,
  tb.nama_tahap,
  pt.status as status_babak,
  coalesce(s.jumlah_juri, 0)::int as jumlah_juri,
  coalesce(s.rata_skor, 0) as rata_skor,
  rank() over (
    partition by pt.tahap_id
    order by coalesce(s.rata_skor, 0) desc, t.nama_tim asc
  )::int as peringkat
from partisipasi_tahap pt
join tim t on t.tim_id = pt.tim_id
join tahap tb on tb.tahap_id = pt.tahap_id
join cabang_lomba c on c.cabang_id = t.cabang_id
left join skor s on s.partisipasi_id = pt.partisipasi_id
where c.kategori in ('hackathon', 'data_science');

create view v_rekap_pemasukan as
select
  e.edisi_id,
  e.tahun,
  coalesce((
    select sum(p.jumlah)
      from pembayaran p
      join tim t on t.tim_id = p.tim_id
      join cabang_lomba c on c.cabang_id = t.cabang_id
     where c.edisi_id = e.edisi_id
       and p.status = 'terverifikasi'
  ), 0) as pemasukan_pendaftaran,
  coalesce((
    select sum(k.nilai_kontrak)
      from kontrak_sponsor k
     where k.edisi_id = e.edisi_id
  ), 0) as pemasukan_sponsor,
  coalesce((
    select sum(p.jumlah)
      from pembayaran p
      join tim t on t.tim_id = p.tim_id
      join cabang_lomba c on c.cabang_id = t.cabang_id
     where c.edisi_id = e.edisi_id
       and p.status = 'terverifikasi'
  ), 0) + coalesce((
    select sum(k.nilai_kontrak)
      from kontrak_sponsor k
     where k.edisi_id = e.edisi_id
  ), 0) as total_pemasukan
from edisi e;

create view v_partisipasi_departemen as
select
  d.departemen_id,
  d.nama_departemen,
  d.fakultas,
  count(distinct a.nrp)::int as jumlah_peserta,
  count(distinct a.tim_id)::int as jumlah_tim
from departemen d
left join mahasiswa m on m.departemen_id = d.departemen_id
left join anggota_tim a on a.nrp = m.nrp
group by d.departemen_id, d.nama_departemen, d.fakultas;

create view v_statistik_submisi as
select
  b.bahasa_id,
  b.nama_bahasa,
  b.versi,
  s.verdict,
  count(*)::int as jumlah
from submisi s
join bahasa_pemrograman b on b.bahasa_id = s.bahasa_id
group by b.bahasa_id, b.nama_bahasa, b.versi, s.verdict;
