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
  jumlah_pendaftaran: number;
  omzet_lunas: string;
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

export async function getStatistikBeranda(): Promise<StatistikBeranda> {
  const row = await queryOne<StatistikBeranda>(
    `select (select count(*)::int from peserta) as jumlah_peserta,
            (select count(*)::int from pendaftaran) as jumlah_pendaftaran,
            coalesce((
              select sum(jumlah_bayar)
                from pembayaran
               where status_verifikasi = 'Lunas'
            ), 0)::text as omzet_lunas`,
  );
  return row ?? { jumlah_peserta: 0, jumlah_pendaftaran: 0, omzet_lunas: "0" };
}
