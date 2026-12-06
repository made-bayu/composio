import { query, queryOne } from "@/lib/db";

export type AntreanJuri = {
  partisipasi_id: number;
  tim_id: number;
  nama_tim: string;
  cabang_id: number;
  nama_cabang: string;
  nama_tahap: string;
  repo_url: string | null;
  anggota: string;
  skor_saya: string | null;
  catatan_saya: string | null;
  rata_skor: string | null;
};

export async function getAntreanJuri(juriId: number): Promise<AntreanJuri[]> {
  return query<AntreanJuri>(
    `select pt.partisipasi_id, t.tim_id, t.nama_tim, c.cabang_id, c.nama_cabang,
            th.nama_tahap,
            (select s.repo_url from submisi s
              where s.partisipasi_id = pt.partisipasi_id and s.repo_url is not null
              order by s.waktu_submit desc limit 1) as repo_url,
            (select string_agg(m.nama_lengkap, ', ' order by m.nama_lengkap)
               from anggota_tim a join mahasiswa m on m.nrp = a.nrp
              where a.tim_id = t.tim_id) as anggota,
            (select pn.skor::text from penilaian pn
              where pn.partisipasi_id = pt.partisipasi_id and pn.juri_id = $1) as skor_saya,
            (select pn.catatan from penilaian pn
              where pn.partisipasi_id = pt.partisipasi_id and pn.juri_id = $1) as catatan_saya,
            (select round(avg(pn.skor), 2)::text from penilaian pn
              where pn.partisipasi_id = pt.partisipasi_id) as rata_skor
       from partisipasi_tahap pt
       join tim t on t.tim_id = pt.tim_id
       join cabang_lomba c on c.cabang_id = t.cabang_id
       join tahap th on th.tahap_id = pt.tahap_id
      where c.kategori in ('hackathon', 'data_science')
        and exists (select 1 from submisi s
                     where s.partisipasi_id = pt.partisipasi_id and s.repo_url is not null)
      order by c.nama_cabang, th.urutan, t.nama_tim`,
    [juriId],
  );
}

export async function getJuriProfil(juriId: number) {
  return queryOne<{
    juri_id: number;
    nama_juri: string;
    email: string;
    asal: string;
    keahlian: string | null;
  }>(
    `select juri_id, nama_juri, email, asal, keahlian from juri where juri_id = $1`,
    [juriId],
  );
}
