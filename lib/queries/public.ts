import { query, queryOne } from "@/lib/db";

export type TahapPublik = {
  id_tahap: number;
  nama_tahap: string;
  mode_pelaksanaan: "Online" | "Offline";
  biaya_pendaftaran: string;
  kuota_lolos: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jumlah_pendaftar: number;
  jumlah_terdaftar: number;
};

export type StatistikBeranda = {
  jumlah_peserta: number;
  jumlah_sekolah: number;
  jumlah_finalis: number;
};

export const GAMBAR_TAHAP = "/cabang/competitive-programming-3.webp";

export async function getTahapPublik(): Promise<TahapPublik[]> {
  return query<TahapPublik>(
    `select id_tahap, nama_tahap, mode_pelaksanaan,
            biaya_pendaftaran::text, kuota_lolos,
            tanggal_mulai::text, tanggal_selesai::text,
            jumlah_pendaftar::int, jumlah_terdaftar::int
       from v_tahap_ringkas
      order by tanggal_mulai`,
  );
}

/**
 * Public-facing figures only. Revenue stays in the panitia dashboard.
 */
export async function getStatistikBeranda(): Promise<StatistikBeranda> {
  const row = await queryOne<StatistikBeranda>(
    `select (select count(*)::int from peserta) as jumlah_peserta,
            (select count(distinct asal_sekolah)::int from peserta) as jumlah_sekolah,
            (select count(pd.id_pendaftaran)::int
               from pendaftaran pd
               join tahap_lomba tl on tl.id_tahap = pd.id_tahap
              where tl.mode_pelaksanaan = 'Offline'
                and pd.status_pendaftaran = 'Terdaftar') as jumlah_finalis`,
  );
  return row ?? { jumlah_peserta: 0, jumlah_sekolah: 0, jumlah_finalis: 0 };
}
