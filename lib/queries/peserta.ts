import { getPool, query, queryOne } from "@/lib/db";

export type ProfilPeserta = {
  id_peserta: number;
  nama_peserta: string;
  asal_sekolah: string;
  email: string;
  no_telepon: string;
  username_tlx: string;
  tanggal_daftar: string;
};

export type PendaftaranPeserta = {
  id_pendaftaran: number;
  id_tahap: number;
  nama_tahap: string;
  mode_pelaksanaan: "Online" | "Offline";
  biaya_pendaftaran: string;
  kuota_lolos: number;
  tanggal_mulai: string;
  tanggal_registrasi: string;
  status_pendaftaran: "Menunggu Pembayaran" | "Terdaftar" | "Ditolak";
  id_pembayaran: number | null;
  status_verifikasi: "Pending" | "Lunas" | "Ditolak" | null;
  metode_pembayaran: string | null;
  jumlah_bayar: string | null;
  skor: string | null;
  peringkat: number | null;
};

export type TahapPilihan = {
  id_tahap: number;
  nama_tahap: string;
  mode_pelaksanaan: "Online" | "Offline";
  biaya_pendaftaran: string;
  kuota_lolos: number;
  tanggal_mulai: string;
  sudah_terdaftar: boolean;
  dibuka: boolean;
  memenuhi_syarat: boolean;
  peringkat_sebelumnya: number | null;
};

export type RingkasanPeserta = {
  jumlah_pendaftaran: number;
  jumlah_lunas: number;
  total_dibayar: string;
  skor_terbaik: string | null;
};

export async function getProfilPeserta(idPeserta: number): Promise<ProfilPeserta | null> {
  return queryOne<ProfilPeserta>(
    `select id_peserta, nama_peserta, asal_sekolah, email, no_telepon, username_tlx,
            tanggal_daftar::text
       from peserta
      where id_peserta = $1`,
    [idPeserta],
  );
}

export async function getPendaftaranPeserta(idPeserta: number): Promise<PendaftaranPeserta[]> {
  return query<PendaftaranPeserta>(
    `select pd.id_pendaftaran,
            tl.id_tahap, tl.nama_tahap, tl.mode_pelaksanaan,
            tl.biaya_pendaftaran::text, tl.kuota_lolos,
            tl.tanggal_mulai::text, pd.tanggal_registrasi::text,
            pd.status_pendaftaran,
            p.id_pembayaran, p.status_verifikasi, p.metode_pembayaran,
            p.jumlah_bayar::text,
            h.skor::text,
            k.peringkat::int
       from pendaftaran pd
       join tahap_lomba tl on tl.id_tahap = pd.id_tahap
       left join lateral (
         select id_pembayaran, status_verifikasi, metode_pembayaran, jumlah_bayar
           from pembayaran
          where id_pendaftaran = pd.id_pendaftaran
          order by id_pembayaran desc
          limit 1
       ) p on true
       left join hasil h on h.id_pendaftaran = pd.id_pendaftaran
       left join v_klasemen k on k.id_pendaftaran = pd.id_pendaftaran
      where pd.id_peserta = $1
      order by tl.tanggal_mulai`,
    [idPeserta],
  );
}

export async function getRingkasanPeserta(idPeserta: number): Promise<RingkasanPeserta> {
  const row = await queryOne<RingkasanPeserta>(
    `select count(pd.id_pendaftaran)::int as jumlah_pendaftaran,
            count(p.id_pembayaran) filter (where p.status_verifikasi = 'Lunas')::int as jumlah_lunas,
            coalesce(sum(p.jumlah_bayar) filter (where p.status_verifikasi = 'Lunas'), 0)::text as total_dibayar,
            (select max(skor)::text from hasil h
               join pendaftaran d on d.id_pendaftaran = h.id_pendaftaran
              where d.id_peserta = $1) as skor_terbaik
       from pendaftaran pd
       left join lateral (
         select id_pembayaran, status_verifikasi, jumlah_bayar
           from pembayaran
          where id_pendaftaran = pd.id_pendaftaran
          order by id_pembayaran desc
          limit 1
       ) p on true
      where pd.id_peserta = $1`,
    [idPeserta],
  );
  return row ?? { jumlah_pendaftaran: 0, jumlah_lunas: 0, total_dibayar: "0", skor_terbaik: null };
}

/**
 * All stages annotated for the registration form: whether the participant is
 * already registered, whether the window is open, and whether the result in
 * the previous stage is inside that stage's kuota_lolos.
 */
export async function getTahapPilihan(idPeserta: number): Promise<TahapPilihan[]> {
  const tahap = await query<{
    id_tahap: number;
    nama_tahap: string;
    mode_pelaksanaan: "Online" | "Offline";
    biaya_pendaftaran: string;
    kuota_lolos: number;
    tanggal_mulai: string;
    tanggal_selesai: string;
  }>(
    `select id_tahap, nama_tahap, mode_pelaksanaan, biaya_pendaftaran::text,
            kuota_lolos, tanggal_mulai::text, tanggal_selesai::text
       from tahap_lomba
      order by tanggal_mulai`,
  );

  const terdaftar = new Set(
    (
      await query<{ id_tahap: number }>(
        `select id_tahap from pendaftaran where id_peserta = $1`,
        [idPeserta],
      )
    ).map((r) => r.id_tahap),
  );

  const peringkat = new Map(
    (
      await query<{ id_tahap: number; peringkat: number }>(
        `select id_tahap, peringkat::int from v_klasemen where id_peserta = $1`,
        [idPeserta],
      )
    ).map((r) => [r.id_tahap, r.peringkat]),
  );

  const today = new Date().toISOString().slice(0, 10);

  return tahap.map((t, i) => {
    const prev = tahap[i - 1];
    const rank = prev ? (peringkat.get(prev.id_tahap) ?? null) : null;
    return {
      id_tahap: t.id_tahap,
      nama_tahap: t.nama_tahap,
      mode_pelaksanaan: t.mode_pelaksanaan,
      biaya_pendaftaran: t.biaya_pendaftaran,
      kuota_lolos: t.kuota_lolos,
      tanggal_mulai: t.tanggal_mulai,
      sudah_terdaftar: terdaftar.has(t.id_tahap),
      dibuka: today <= t.tanggal_mulai,
      memenuhi_syarat: prev ? rank !== null && rank <= prev.kuota_lolos : true,
      peringkat_sebelumnya: rank,
    };
  });
}

export async function getPendaftaran(
  idPendaftaran: number,
  idPeserta: number,
): Promise<PendaftaranPeserta | null> {
  const rows = await getPendaftaranPeserta(idPeserta);
  return rows.find((r) => r.id_pendaftaran === idPendaftaran) ?? null;
}

/** Calls sp_daftar_tahap; the procedure validates duplicates, date, and qualification. */
export async function daftarTahap(idPeserta: number, idTahap: number): Promise<number | null> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const res = await client.query<{ o_id_pendaftaran: number }>(
      "call sp_daftar_tahap($1, $2, null)",
      [idPeserta, idTahap],
    );
    await client.query("commit");
    return res.rows[0]?.o_id_pendaftaran ?? null;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

/** Updates the method on the pending payment that belongs to this participant. */
export async function simpanMetodePembayaran(
  idPendaftaran: number,
  idPeserta: number,
  metode: string,
): Promise<number | null> {
  const row = await queryOne<{ id_pembayaran: number }>(
    `update pembayaran p
        set metode_pembayaran = $3,
            tanggal_bayar = now()
       from pendaftaran pd
      where p.id_pendaftaran = pd.id_pendaftaran
        and pd.id_pendaftaran = $1
        and pd.id_peserta = $2
        and p.status_verifikasi = 'Pending'
      returning p.id_pembayaran`,
    [idPendaftaran, idPeserta, metode],
  );
  return row?.id_pembayaran ?? null;
}
