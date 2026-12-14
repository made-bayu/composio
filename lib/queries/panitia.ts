import { getPool, query, queryOne } from "@/lib/db";

export type RingkasanPanitia = {
  jumlah_peserta: number;
  jumlah_pendaftaran: number;
  menunggu_verifikasi: number;
  omzet_lunas: string;
  pending_nominal: string;
};

export type PendaftaranRow = {
  id_pendaftaran: number;
  id_peserta: number;
  nama_peserta: string;
  asal_sekolah: string;
  id_tahap: number;
  nama_tahap: string;
  tanggal_registrasi: string;
  status_pendaftaran: string;
  status_verifikasi: string | null;
  metode_pembayaran: string | null;
  jumlah_bayar: string | null;
  skor: string | null;
  peringkat: number | null;
};

export type PembayaranRow = {
  id_pembayaran: number;
  id_pendaftaran: number;
  nama_peserta: string;
  nama_tahap: string;
  jumlah_bayar: string;
  metode_pembayaran: string;
  tanggal_bayar: string;
  status_verifikasi: "Pending" | "Lunas" | "Ditolak";
  verifikator: string | null;
};

export type PesertaRow = {
  id_peserta: number;
  nama_peserta: string;
  asal_sekolah: string;
  email: string;
  no_telepon: string;
  username_tlx: string;
  tanggal_daftar: string;
  jumlah_pendaftaran: number;
  total_lunas: string;
  login_key: string | null;
};

export type TahapRow = {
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

export type LaporanRow = {
  id_tahap: number;
  nama_tahap: string;
  biaya_pendaftaran: string;
  jumlah_pendaftar: number;
  pembayaran_lunas: number;
  pembayaran_pending: number;
  pembayaran_ditolak: number;
  omzet_lunas: string;
  potensi_omzet: string;
  rata_bayar_lunas: string;
};

export type KlasemenRow = {
  id_tahap: number;
  nama_tahap: string;
  id_peserta: number;
  nama_peserta: string;
  asal_sekolah: string;
  username_tlx: string;
  skor: string;
  peringkat: number;
};

export async function getRingkasanPanitia(): Promise<RingkasanPanitia> {
  const row = await queryOne<RingkasanPanitia>(
    `select (select count(*)::int from peserta) as jumlah_peserta,
            (select count(*)::int from pendaftaran) as jumlah_pendaftaran,
            (select count(*)::int from pembayaran where status_verifikasi = 'Pending') as menunggu_verifikasi,
            coalesce((select sum(jumlah_bayar) from pembayaran where status_verifikasi = 'Lunas'), 0)::text as omzet_lunas,
            coalesce((select sum(jumlah_bayar) from pembayaran where status_verifikasi = 'Pending'), 0)::text as pending_nominal`,
  );
  return (
    row ?? {
      jumlah_peserta: 0,
      jumlah_pendaftaran: 0,
      menunggu_verifikasi: 0,
      omzet_lunas: "0",
      pending_nominal: "0",
    }
  );
}

export async function listPendaftaran(filter?: {
  idTahap?: number;
  status?: string;
}): Promise<PendaftaranRow[]> {
  const params: unknown[] = [];
  const where: string[] = [];
  if (filter?.idTahap) {
    params.push(filter.idTahap);
    where.push(`pd.id_tahap = $${params.length}`);
  }
  if (filter?.status) {
    params.push(filter.status);
    where.push(`pd.status_pendaftaran = $${params.length}`);
  }
  return query<PendaftaranRow>(
    `select pd.id_pendaftaran, pd.id_peserta, ps.nama_peserta, ps.asal_sekolah,
            tl.id_tahap, tl.nama_tahap, pd.tanggal_registrasi::text,
            pd.status_pendaftaran,
            p.status_verifikasi, p.metode_pembayaran, p.jumlah_bayar::text,
            h.skor::text,
            k.peringkat::int
       from pendaftaran pd
       join peserta ps     on ps.id_peserta = pd.id_peserta
       join tahap_lomba tl on tl.id_tahap = pd.id_tahap
       left join lateral (
         select status_verifikasi, metode_pembayaran, jumlah_bayar
           from pembayaran
          where id_pendaftaran = pd.id_pendaftaran
          order by id_pembayaran desc
          limit 1
       ) p on true
       left join hasil h     on h.id_pendaftaran = pd.id_pendaftaran
       left join v_klasemen k on k.id_pendaftaran = pd.id_pendaftaran
      ${where.length ? "where " + where.join(" and ") : ""}
      order by pd.tanggal_registrasi desc`,
    params,
  );
}

export async function listPembayaran(filter?: {
  status?: "Pending" | "Lunas" | "Ditolak";
}): Promise<PembayaranRow[]> {
  const params: unknown[] = [];
  const where: string[] = [];
  if (filter?.status) {
    params.push(filter.status);
    where.push(`p.status_verifikasi = $${params.length}`);
  }
  return query<PembayaranRow>(
    `select p.id_pembayaran, p.id_pendaftaran, ps.nama_peserta, tl.nama_tahap,
            p.jumlah_bayar::text, p.metode_pembayaran, p.tanggal_bayar::text,
            p.status_verifikasi,
            pn.nama_panitia as verifikator
       from pembayaran p
       join pendaftaran pd on pd.id_pendaftaran = p.id_pendaftaran
       join peserta ps     on ps.id_peserta = pd.id_peserta
       join tahap_lomba tl on tl.id_tahap = pd.id_tahap
       left join panitia pn on pn.id_panitia = p.id_panitia
      ${where.length ? "where " + where.join(" and ") : ""}
      order by (p.status_verifikasi = 'Pending') desc, p.tanggal_bayar desc`,
    params,
  );
}

/** Calls sp_verifikasi_pembayaran; the trigger updates the registration status. */
export async function verifikasiPembayaran(
  idPembayaran: number,
  idPanitia: number,
  status: "Pending" | "Lunas" | "Ditolak",
): Promise<void> {
  await query("call sp_verifikasi_pembayaran($1, $2, $3)", [idPembayaran, idPanitia, status]);
}

export async function listPeserta(): Promise<PesertaRow[]> {
  return query<PesertaRow>(
    `select ps.id_peserta, ps.nama_peserta, ps.asal_sekolah, ps.email, ps.no_telepon,
            ps.username_tlx,
            ps.tanggal_daftar::text,
            count(pd.id_pendaftaran)::int as jumlah_pendaftaran,
            coalesce(sum(p.jumlah_bayar) filter (where p.status_verifikasi = 'Lunas'), 0)::text as total_lunas,
            a.login_key
       from peserta ps
       left join pendaftaran pd on pd.id_peserta = ps.id_peserta
       left join lateral (
         select status_verifikasi, jumlah_bayar
           from pembayaran
          where id_pendaftaran = pd.id_pendaftaran
          order by id_pembayaran desc
          limit 1
       ) p on true
       left join akun a on a.peserta_id = ps.id_peserta
      group by ps.id_peserta, ps.nama_peserta, ps.asal_sekolah, ps.email, ps.no_telepon,
               ps.username_tlx, ps.tanggal_daftar, a.login_key
      order by ps.nama_peserta`,
  );
}

export type PesertaInput = {
  nama_peserta: string;
  asal_sekolah: string;
  email: string;
  no_telepon: string;
  username_tlx: string;
};

export async function createPeserta(
  input: PesertaInput,
  passwordHash: string,
): Promise<number> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const res = await client.query<{ id_peserta: number }>(
      `insert into peserta (nama_peserta, asal_sekolah, email, no_telepon, username_tlx)
       values ($1, $2, $3, $4, $5)
       returning id_peserta`,
      [
        input.nama_peserta,
        input.asal_sekolah,
        input.email,
        input.no_telepon,
        input.username_tlx,
      ],
    );
    const id = res.rows[0].id_peserta;
    await client.query(
      `insert into akun (login_key, password_hash, peserta_id)
       values (lower($1), $2, $3)`,
      [input.email, passwordHash, id],
    );
    await client.query("commit");
    return id;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function updatePeserta(id: number, input: PesertaInput): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const res = await client.query(
      `update peserta
          set nama_peserta = $2, asal_sekolah = $3, email = $4, no_telepon = $5,
              username_tlx = $6
        where id_peserta = $1
        returning email`,
      [
        id,
        input.nama_peserta,
        input.asal_sekolah,
        input.email,
        input.no_telepon,
        input.username_tlx,
      ],
    );
    if (!res.rowCount) throw new Error("Peserta tidak ditemukan.");
    await client.query(`update akun set login_key = lower($2) where peserta_id = $1`, [
      id,
      input.email,
    ]);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function listTahap(): Promise<TahapRow[]> {
  return query<TahapRow>(
    `select id_tahap, nama_tahap, mode_pelaksanaan, biaya_pendaftaran::text,
            kuota_lolos, tanggal_mulai::text, tanggal_selesai::text,
            jumlah_pendaftar::int, jumlah_terdaftar::int
       from v_tahap_ringkas
      order by tanggal_mulai`,
  );
}

export type TahapInput = {
  nama_tahap: string;
  mode_pelaksanaan: "Online" | "Offline";
  biaya_pendaftaran: string;
  kuota_lolos: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
};

export async function createTahap(input: TahapInput): Promise<number> {
  const row = await queryOne<{ id_tahap: number }>(
    `insert into tahap_lomba
       (nama_tahap, mode_pelaksanaan, biaya_pendaftaran, kuota_lolos, tanggal_mulai, tanggal_selesai)
     values ($1, $2, $3, $4, $5, $6)
     returning id_tahap`,
    [
      input.nama_tahap,
      input.mode_pelaksanaan,
      input.biaya_pendaftaran,
      input.kuota_lolos,
      input.tanggal_mulai,
      input.tanggal_selesai,
    ],
  );
  return row!.id_tahap;
}

export async function updateTahap(id: number, input: TahapInput): Promise<void> {
  await query(
    `update tahap_lomba
        set nama_tahap = $2, mode_pelaksanaan = $3, biaya_pendaftaran = $4,
            kuota_lolos = $5, tanggal_mulai = $6, tanggal_selesai = $7
      where id_tahap = $1`,
    [
      id,
      input.nama_tahap,
      input.mode_pelaksanaan,
      input.biaya_pendaftaran,
      input.kuota_lolos,
      input.tanggal_mulai,
      input.tanggal_selesai,
    ],
  );
}

export async function getLaporan(): Promise<LaporanRow[]> {
  return query<LaporanRow>(
    `select id_tahap, nama_tahap, biaya_pendaftaran::text,
            jumlah_pendaftar::int, pembayaran_lunas::int,
            pembayaran_pending::int, pembayaran_ditolak::int,
            omzet_lunas::text, potensi_omzet::text, rata_bayar_lunas::text
       from v_laporan_keuangan
      order by id_tahap`,
  );
}

export async function getKlasemen(idTahap?: number): Promise<KlasemenRow[]> {
  const params: unknown[] = [];
  const where = idTahap ? "where id_tahap = $1" : "";
  if (idTahap) params.push(idTahap);
  return query<KlasemenRow>(
    `select id_tahap, nama_tahap, id_peserta, nama_peserta, asal_sekolah, username_tlx,
            skor::text, peringkat::int
       from v_klasemen
      ${where}
      order by id_tahap, peringkat`,
    params,
  );
}

export async function getPendaftaranSiapSkor(idTahap: number): Promise<PendaftaranRow[]> {
  return query<PendaftaranRow>(
    `select pd.id_pendaftaran, pd.id_peserta, ps.nama_peserta, ps.asal_sekolah,
            tl.id_tahap, tl.nama_tahap, pd.tanggal_registrasi::text,
            pd.status_pendaftaran,
            p.status_verifikasi, p.metode_pembayaran, p.jumlah_bayar::text,
            h.skor::text, null::int as peringkat
       from pendaftaran pd
       join peserta ps     on ps.id_peserta = pd.id_peserta
       join tahap_lomba tl on tl.id_tahap = pd.id_tahap
       left join lateral (
         select status_verifikasi, metode_pembayaran, jumlah_bayar
           from pembayaran
          where id_pendaftaran = pd.id_pendaftaran
          order by id_pembayaran desc
          limit 1
       ) p on true
       left join hasil h on h.id_pendaftaran = pd.id_pendaftaran
      where pd.id_tahap = $1
        and pd.status_pendaftaran = 'Terdaftar'
      order by ps.nama_peserta`,
    [idTahap],
  );
}

export async function deletePeserta(idPeserta: number): Promise<void> {
  await query(`delete from peserta where id_peserta = $1`, [idPeserta]);
}

export async function deleteTahap(idTahap: number): Promise<void> {
  await query(`delete from tahap_lomba where id_tahap = $1`, [idTahap]);
}

export async function inputHasil(
  idPendaftaran: number,
  idPanitia: number,
  skor: number,
): Promise<void> {
  await query(
    `insert into hasil (id_pendaftaran, id_panitia, skor)
     values ($1, $2, $3)
     on conflict (id_pendaftaran)
     do update set skor = excluded.skor, id_panitia = excluded.id_panitia, waktu_input = now()`,
    [idPendaftaran, idPanitia, skor],
  );
}
