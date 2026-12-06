import { query, queryOne } from "@/lib/db";
import { isProjectCategory } from "@/lib/format";

export type TimRingkas = {
  tim_id: number;
  nama_tim: string;
  cabang_id: number;
  nama_cabang: string;
  kategori: string;
  ketua_nrp: string;
  status_bayar: string | null;
  terdaftar_resmi: boolean;
};

export async function getTimMahasiswa(nrp: string): Promise<TimRingkas[]> {
  return query<TimRingkas>(
    `select t.tim_id, t.nama_tim, t.cabang_id, c.nama_cabang, c.kategori,
            t.ketua_nrp,
            (select p.status from pembayaran p
              where p.tim_id = t.tim_id
              order by p.tgl_bayar desc limit 1) as status_bayar,
            exists (select 1 from pembayaran p
                     where p.tim_id = t.tim_id and p.status = 'terverifikasi') as terdaftar_resmi
       from anggota_tim a
       join tim t on t.tim_id = a.tim_id
       join cabang_lomba c on c.cabang_id = t.cabang_id
      where a.nrp = $1
      order by t.tgl_daftar desc`,
    [nrp],
  );
}

export type Anggota = {
  nrp: string;
  nama_lengkap: string;
  departemen: string;
};

export async function getAnggota(timId: number): Promise<Anggota[]> {
  return query<Anggota>(
    `select m.nrp, m.nama_lengkap, d.nama_departemen as departemen
       from anggota_tim a
       join mahasiswa m on m.nrp = a.nrp
       join departemen d on d.departemen_id = m.departemen_id
      where a.tim_id = $1
      order by m.nama_lengkap`,
    [timId],
  );
}

export type Partisipasi = {
  partisipasi_id: number;
  tim_id: number;
  tahap_id: number;
  nama_tahap: string;
  urutan: number;
  cabang_id: number;
  kategori: string;
  status: string;
};

export async function getPartisipasiTim(timId: number): Promise<Partisipasi[]> {
  return query<Partisipasi>(
    `select pt.partisipasi_id, pt.tim_id, pt.tahap_id, th.nama_tahap,
            th.urutan, th.cabang_id, c.kategori, pt.status
       from partisipasi_tahap pt
       join tahap th on th.tahap_id = pt.tahap_id
       join cabang_lomba c on c.cabang_id = th.cabang_id
      where pt.tim_id = $1
      order by th.urutan`,
    [timId],
  );
}

export async function getSubmisi(partisipasiId: number) {
  return query<{
    submisi_id: number;
    kode_soal: string | null;
    verdict: string;
    waktu_submit: string;
    repo_url: string | null;
    nama_bahasa: string;
  }>(
    `select s.submisi_id, s.kode_soal, s.verdict,
            s.waktu_submit::text, s.repo_url, b.nama_bahasa
       from submisi s
       join bahasa_pemrograman b on b.bahasa_id = s.bahasa_id
      where s.partisipasi_id = $1
      order by s.waktu_submit desc`,
    [partisipasiId],
  );
}

export async function getPembayaran(timId: number) {
  return query<{
    pembayaran_id: number;
    jumlah: string;
    metode: string | null;
    bukti_url: string | null;
    status: string;
    tgl_bayar: string;
  }>(
    `select pembayaran_id, jumlah::text, metode, bukti_url, status, tgl_bayar::text
       from pembayaran
      where tim_id = $1
      order by tgl_bayar desc`,
    [timId],
  );
}

export async function getMahasiswaByNrp(nrp: string) {
  return queryOne<{
    nrp: string;
    nama_lengkap: string;
    email: string;
    departemen: string;
    angkatan: number;
  }>(
    `select m.nrp, m.nama_lengkap, m.email, d.nama_departemen as departemen, m.angkatan
       from mahasiswa m
       join departemen d on d.departemen_id = m.departemen_id
      where m.nrp = $1`,
    [nrp],
  );
}

export async function getCekAnggota(nrp: string) {
  return queryOne<{ nrp: string; nama_lengkap: string; departemen: string }>(
    `select m.nrp, m.nama_lengkap, d.nama_departemen as departemen
       from mahasiswa m
       join departemen d on d.departemen_id = m.departemen_id
      where m.nrp = $1`,
    [nrp],
  );
}

export async function getKategoriCabang(cabangId: number): Promise<string | null> {
  const row = await queryOne<{ kategori: string }>(
    `select kategori from cabang_lomba where cabang_id = $1`,
    [cabangId],
  );
  return row?.kategori ?? null;
}

export { isProjectCategory };

/** Dashboard payload in one round trip: profile, teams, stages, payments. */
export async function getDasborPeserta(nrp: string) {
  const [profil, tims, partisipasi, pembayaran] = await Promise.all([
    getMahasiswaByNrp(nrp),
    getTimMahasiswa(nrp),
    query<Partisipasi & { nama_tim: string }>(
      `select pt.partisipasi_id, pt.tim_id, pt.tahap_id, th.nama_tahap,
              th.urutan, th.cabang_id, c.kategori, pt.status, t.nama_tim
         from partisipasi_tahap pt
         join tahap th on th.tahap_id = pt.tahap_id
         join cabang_lomba c on c.cabang_id = th.cabang_id
         join tim t on t.tim_id = pt.tim_id
        where pt.tim_id in (select tim_id from anggota_tim where nrp = $1)
        order by pt.tim_id, th.urutan`,
      [nrp],
    ),
    query<{
      pembayaran_id: number;
      tim_id: number;
      jumlah: string;
      metode: string | null;
      status: string;
      tgl_bayar: string;
    }>(
      `select pembayaran_id, tim_id, jumlah::text, metode, status, tgl_bayar::text
         from pembayaran
        where tim_id in (select tim_id from anggota_tim where nrp = $1)
        order by tgl_bayar desc`,
      [nrp],
    ),
  ]);

  return { profil, tims, partisipasi, pembayaran };
}
