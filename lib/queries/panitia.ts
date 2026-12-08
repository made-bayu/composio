import { query, queryOne } from "@/lib/db";

export type Ringkasan = {
  tim: number;
  menunggu: number;
  terverifikasi: number;
  ditolak: number;
  pemasukan: string;
  sponsor: string;
};

export async function getRingkasanPanitia(): Promise<Ringkasan> {
  const row = await queryOne<Ringkasan>(
    `select
       (select count(*)::int from tim) as tim,
       (select count(*)::int from pembayaran where status = 'menunggu') as menunggu,
       (select count(*)::int from pembayaran where status = 'terverifikasi') as terverifikasi,
       (select count(*)::int from pembayaran where status = 'ditolak') as ditolak,
       coalesce((select sum(jumlah) from pembayaran where status = 'terverifikasi'), 0)::text as pemasukan,
       coalesce((select sum(nilai_kontrak) from kontrak_sponsor), 0)::text as sponsor`,
  );
  return row ?? {
    tim: 0,
    menunggu: 0,
    terverifikasi: 0,
    ditolak: 0,
    pemasukan: "0",
    sponsor: "0",
  };
}

export type VerifikasiRow = {
  pembayaran_id: number;
  tim_id: number;
  nama_tim: string;
  nama_cabang: string;
  jumlah: string;
  metode: string | null;
  bukti_url: string | null;
  status: string;
  tgl_bayar: string;
};

export async function getPembayaranMasuk(): Promise<VerifikasiRow[]> {
  return query<VerifikasiRow>(
    `select p.pembayaran_id, p.tim_id, t.nama_tim, c.nama_cabang,
            p.jumlah::text, p.metode, p.bukti_url, p.status, p.tgl_bayar::text
       from pembayaran p
       join tim t on t.tim_id = p.tim_id
       join cabang_lomba c on c.cabang_id = t.cabang_id
      order by case p.status when 'menunggu' then 0 when 'ditolak' then 1 else 2 end,
               p.tgl_bayar desc`,
  );
}

export type TimPanitia = {
  tim_id: number;
  nama_tim: string;
  nama_cabang: string;
  ketua: string;
  jumlah_anggota: number;
  status_bayar: string | null;
  lolos_terakhir: string | null;
};

export async function getSemuaTim(): Promise<TimPanitia[]> {
  return query<TimPanitia>(
    `select t.tim_id, t.nama_tim, c.nama_cabang,
            m.nama_lengkap as ketua,
            (select count(*)::int from anggota_tim a where a.tim_id = t.tim_id) as jumlah_anggota,
            (select p.status from pembayaran p
              where p.tim_id = t.tim_id
              order by p.tgl_bayar desc limit 1) as status_bayar,
            (select pt.status from partisipasi_tahap pt
              join tahap th on th.tahap_id = pt.tahap_id
              where pt.tim_id = t.tim_id
              order by th.urutan desc limit 1) as lolos_terakhir
       from tim t
       join cabang_lomba c on c.cabang_id = t.cabang_id
       join mahasiswa m on m.nrp = t.ketua_nrp
      order by c.nama_cabang, t.nama_tim`,
  );
}

export type PartisipasiPanitia = {
  partisipasi_id: number;
  tim_id: number;
  nama_tim: string;
  cabang_id: number;
  nama_cabang: string;
  tahap_id: number;
  nama_tahap: string;
  urutan: number;
  status: string;
};

export async function getPartisipasiPanitia(): Promise<PartisipasiPanitia[]> {
  return query<PartisipasiPanitia>(
    `select pt.partisipasi_id, pt.tim_id, t.nama_tim, c.cabang_id, c.nama_cabang,
            pt.tahap_id, th.nama_tahap, th.urutan, pt.status
       from partisipasi_tahap pt
       join tim t on t.tim_id = pt.tim_id
       join cabang_lomba c on c.cabang_id = t.cabang_id
       join tahap th on th.tahap_id = pt.tahap_id
      order by c.nama_cabang, th.urutan, t.nama_tim`,
  );
}

export async function getMasterRingkas() {
  const [departemen, mahasiswa, juri, sponsor] = await Promise.all([
    query<{ departemen_id: number; nama_departemen: string; fakultas: string; jumlah: number }>(
      `select d.departemen_id, d.nama_departemen, d.fakultas,
              (select count(*)::int from mahasiswa m where m.departemen_id = d.departemen_id) as jumlah
         from departemen d order by d.nama_departemen`,
    ),
    query<{ nrp: string; nama_lengkap: string; departemen: string; angkatan: number }>(
      `select m.nrp, m.nama_lengkap, d.nama_departemen as departemen, m.angkatan
         from mahasiswa m join departemen d on d.departemen_id = m.departemen_id
        order by m.nama_lengkap`,
    ),
    query<{ juri_id: number; nama_juri: string; email: string; asal: string; keahlian: string | null }>(
      `select juri_id, nama_juri, email, asal, keahlian from juri order by nama_juri`,
    ),
    query<{ sponsor_id: number; nama_perusahaan: string; bidang_industri: string | null; kontak_email: string }>(
      `select sponsor_id, nama_perusahaan, bidang_industri, kontak_email
         from sponsor order by nama_perusahaan`,
    ),
  ]);
  return { departemen, mahasiswa, juri, sponsor };
}

export async function getLaporan() {
  const [pemasukan, departemen, submisi] = await Promise.all([
    query<{ tahun: number; pemasukan_pendaftaran: string; pemasukan_sponsor: string; total_pemasukan: string }>(
      `select tahun, pemasukan_pendaftaran::text, pemasukan_sponsor::text, total_pemasukan::text
         from v_pemasukan_edisi order by tahun desc`,
    ),
    query<{ nama_departemen: string; fakultas: string; jumlah_peserta: number; jumlah_tim: number }>(
      `select nama_departemen, fakultas, jumlah_peserta, jumlah_tim
         from v_peserta_per_departemen order by jumlah_peserta desc`,
    ),
    query<{ nama_bahasa: string; versi: string; verdict: string; jumlah: number }>(
      `select nama_bahasa, versi, verdict, jumlah
         from v_statistik_submisi order by nama_bahasa, verdict`,
    ),
  ]);
  return { pemasukan, departemen, submisi };
}

export async function getTahapById(tahapId: number) {
  return queryOne<{ tahap_id: number; cabang_id: number; urutan: number; nama_tahap: string }>(
    `select tahap_id, cabang_id, urutan, nama_tahap from tahap where tahap_id = $1`,
    [tahapId],
  );
}

export async function getTahapBerikut(cabangId: number, urutan: number) {
  return queryOne<{ tahap_id: number; nama_tahap: string }>(
    `select tahap_id, nama_tahap from tahap
      where cabang_id = $1 and urutan = $2`,
    [cabangId, urutan],
  );
}
