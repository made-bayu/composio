import { query } from "@/lib/db";

export type Cabang = {
  cabang_id: number;
  edisi_id: number;
  nama_cabang: string;
  kategori: string;
  biaya_daftar: string;
  kuota_tim: number;
  min_anggota: number;
  maks_anggota: number;
  batas_daftar: string;
  terdaftar: number;
  sisa_kuota: number;
};

export type Tahap = {
  tahap_id: number;
  cabang_id: number;
  nama_tahap: string;
  urutan: number;
  tgl_pelaksanaan: string | null;
};

export type Edisi = {
  edisi_id: number;
  tahun: number;
  tema: string | null;
  tgl_mulai: string;
  tgl_selesai: string;
};

export async function getEdisiAktif(): Promise<Edisi | null> {
  const rows = await query<Edisi>(
    `select edisi_id, tahun, tema, tgl_mulai::text, tgl_selesai::text
       from edisi
      order by tahun desc
      limit 1`,
  );
  return rows[0] ?? null;
}

export async function getCabang(): Promise<Cabang[]> {
  return query<Cabang>(
    `select cabang_id, edisi_id, nama_cabang, kategori,
            biaya_daftar::text, kuota_tim, min_anggota, maks_anggota,
            batas_daftar::text,
            terdaftar::int as terdaftar,
            sisa_kuota::int as sisa_kuota
       from v_sisa_kuota
      order by cabang_id`,
  );
}

export async function getTahap(cabangId?: number): Promise<Tahap[]> {
  if (cabangId) {
    return query<Tahap>(
      `select tahap_id, cabang_id, nama_tahap, urutan, tgl_pelaksanaan::text
         from tahap
        where cabang_id = $1
        order by urutan`,
      [cabangId],
    );
  }
  return query<Tahap>(
    `select tahap_id, cabang_id, nama_tahap, urutan, tgl_pelaksanaan::text
       from tahap
      order by cabang_id, urutan`,
  );
}

export type PeringkatSoal = {
  partisipasi_id: number;
  tim_id: number;
  nama_tim: string;
  cabang_id: number;
  nama_tahap: string;
  status_babak: string;
  jumlah_ac: number;
  waktu_terakhir: string | null;
  peringkat: number;
};

export type PeringkatProyek = {
  partisipasi_id: number;
  tim_id: number;
  nama_tim: string;
  cabang_id: number;
  nama_tahap: string;
  status_babak: string;
  jumlah_juri: number;
  rata_skor: string;
  peringkat: number;
};

export async function getPeringkat(
  cabangId: number,
  tahapId: number,
): Promise<PeringkatSoal[] | PeringkatProyek[]> {
  const kategori = await query<{ kategori: string }>(
    `select kategori from cabang_lomba where cabang_id = $1`,
    [cabangId],
  );
  const k = kategori[0]?.kategori;
  if (k === "hackathon" || k === "data_science") {
    return query<PeringkatProyek>(
      `select partisipasi_id, tim_id, nama_tim, cabang_id, nama_tahap,
              status_babak, jumlah_juri, rata_skor::text, peringkat
         from v_peringkat_proyek
        where cabang_id = $1 and nama_tahap = (
          select nama_tahap from tahap where tahap_id = $2
        )
        order by peringkat`,
      [cabangId, tahapId],
    );
  }
  return query<PeringkatSoal>(
    `select partisipasi_id, tim_id, nama_tim, cabang_id, nama_tahap,
            status_babak, jumlah_ac, waktu_terakhir::text, peringkat
       from v_peringkat_soal
      where cabang_id = $1 and nama_tahap = (
        select nama_tahap from tahap where tahap_id = $2
      )
      order by peringkat`,
    [cabangId, tahapId],
  );
}

export type Sponsor = {
  sponsor_id: number;
  nama_perusahaan: string;
  bidang_industri: string | null;
  paket: string;
  nilai_kontrak: string;
};

export async function getSponsor(edisiId: number): Promise<Sponsor[]> {
  return query<Sponsor>(
    `select s.sponsor_id, s.nama_perusahaan, s.bidang_industri,
            k.paket, k.nilai_kontrak::text
       from sponsor s
       join kontrak_sponsor k on k.sponsor_id = s.sponsor_id
      where k.edisi_id = $1
      order by case k.paket
        when 'platinum' then 1 when 'gold' then 2
        when 'silver' then 3 else 4 end,
        s.nama_perusahaan`,
    [edisiId],
  );
}

export async function getBahasa(cabangId: number) {
  return query<{ bahasa_id: number; nama_bahasa: string; versi: string }>(
    `select b.bahasa_id, b.nama_bahasa, b.versi
       from cabang_bahasa cb
       join bahasa_pemrograman b on b.bahasa_id = cb.bahasa_id
      where cb.cabang_id = $1
      order by b.nama_bahasa`,
    [cabangId],
  );
}

/** All branch -> language links in one round trip (avoids N+1). */
export async function getSemuaBahasa(): Promise<
  Map<number, { bahasa_id: number; nama_bahasa: string; versi: string }[]>
> {
  const rows = await query<{
    cabang_id: number;
    bahasa_id: number;
    nama_bahasa: string;
    versi: string;
  }>(
    `select cb.cabang_id, b.bahasa_id, b.nama_bahasa, b.versi
       from cabang_bahasa cb
       join bahasa_pemrograman b on b.bahasa_id = cb.bahasa_id
      order by cb.cabang_id, b.nama_bahasa`,
  );

  const grouped = new Map<
    number,
    { bahasa_id: number; nama_bahasa: string; versi: string }[]
  >();
  for (const { cabang_id, ...rest } of rows) {
    const list = grouped.get(cabang_id);
    if (list) list.push(rest);
    else grouped.set(cabang_id, [rest]);
  }
  return grouped;
}

/** All stages grouped by branch in one round trip (avoids N+1). */
export async function getSemuaTahap(): Promise<Map<number, Tahap[]>> {
  const rows = await getTahap(undefined);
  const grouped = new Map<number, Tahap[]>();
  for (const row of rows) {
    const list = grouped.get(row.cabang_id);
    if (list) list.push(row);
    else grouped.set(row.cabang_id, [row]);
  }
  return grouped;
}

/** Home page payload in a single round trip. */
export async function getBerandaData() {
  const [edisi, cabang, sponsor] = await Promise.all([
    getEdisiAktif(),
    getCabang(),
    query<Sponsor>(
      `select s.sponsor_id, s.nama_perusahaan, s.bidang_industri,
              k.paket, k.nilai_kontrak::text
         from sponsor s
         join kontrak_sponsor k on k.sponsor_id = s.sponsor_id
        where k.edisi_id = (select edisi_id from edisi order by tahun desc limit 1)
        order by case k.paket
          when 'platinum' then 1 when 'gold' then 2
          when 'silver' then 3 else 4 end,
          s.nama_perusahaan`,
    ),
  ]);
  return { edisi, cabang, sponsor };
}
