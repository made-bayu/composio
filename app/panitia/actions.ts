"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { dbMessage, queryOne, withTransaction } from "@/lib/db";

export type PanitiaState = { error?: string; ok?: string };

const DEFAULT_PASSWORD = "composio123";

export async function verifikasiAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  await requireRole("panitia");
  const pembayaranId = Number(formData.get("pembayaran_id"));
  const status = String(formData.get("status") ?? "");
  if (!["terverifikasi", "ditolak", "menunggu"].includes(status)) {
    return { error: "Status tidak valid." };
  }

  try {
    await withTransaction(async (client) => {
      const row = await client.query<{ tim_id: number; cabang_id: number }>(
        `update pembayaran p
            set status = $2
          from tim t
         where t.tim_id = p.tim_id and p.pembayaran_id = $1
         returning p.tim_id, t.cabang_id`,
        [pembayaranId, status],
      );

      if (!row.rows[0]) throw new Error("Pembayaran tidak ditemukan.");

      if (status === "terverifikasi") {
        const { tim_id, cabang_id } = row.rows[0];
        const tahap = await client.query<{ tahap_id: number }>(
          `select tahap_id from tahap where cabang_id = $1 order by urutan limit 1`,
          [cabang_id],
        );
        if (tahap.rows[0]) {
          await client.query(
            `insert into partisipasi_tahap (tim_id, tahap_id)
             values ($1, $2)
             on conflict (tim_id, tahap_id) do nothing`,
            [tim_id, tahap.rows[0].tahap_id],
          );
        }
      }
    });
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia");
  return { ok: `Pembayaran ditandai ${status}.` };
}

export async function statusPartisipasiAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  await requireRole("panitia");
  const partisipasiId = Number(formData.get("partisipasi_id"));
  const status = String(formData.get("status") ?? "");
  if (!["berjalan", "lolos", "gugur"].includes(status)) {
    return { error: "Status tidak valid." };
  }

  try {
    await queryOne(
      `update partisipasi_tahap set status = $2 where partisipasi_id = $1 returning partisipasi_id`,
      [partisipasiId, status],
    );
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia");
  return { ok: `Status diubah menjadi ${status}.` };
}

export async function promosikanAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  await requireRole("panitia");
  const timId = Number(formData.get("tim_id"));
  const tahapId = Number(formData.get("tahap_id"));

  try {
    await withTransaction(async (client) => {
      const current = await client.query<{ urutan: number; cabang_id: number }>(
        `select urutan, cabang_id from tahap where tahap_id = $1`,
        [tahapId],
      );
      if (!current.rows[0]) throw new Error("Babak tidak ditemukan.");

      const next = await client.query<{ tahap_id: number }>(
        `select tahap_id from tahap
          where cabang_id = $1 and urutan = $2`,
        [current.rows[0].cabang_id, current.rows[0].urutan + 1],
      );
      if (!next.rows[0]) throw new Error("Tidak ada babak berikutnya.");

      await client.query(
        `insert into partisipasi_tahap (tim_id, tahap_id)
         values ($1, $2)`,
        [timId, next.rows[0].tahap_id],
      );
    });
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia");
  return { ok: "Tim dimasukkan ke babak berikutnya." };
}

export async function tambahMahasiswaAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  await requireRole("panitia");
  const nrp = String(formData.get("nrp") ?? "").trim();
  const nama = String(formData.get("nama_lengkap") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const noHp = String(formData.get("no_hp") ?? "").trim();
  const departemenId = Number(formData.get("departemen_id"));
  const angkatan = Number(formData.get("angkatan"));

  if (nrp.length !== 10) return { error: "NRP harus 10 karakter." };
  if (!nama || !email || !departemenId) return { error: "Lengkapi data mahasiswa." };

  try {
    const hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
    await withTransaction(async (client) => {
      await client.query(
        `insert into mahasiswa (nrp, departemen_id, nama_lengkap, email, no_hp, angkatan)
         values ($1, $2, $3, $4, $5, $6)`,
        [nrp, departemenId, nama, email, noHp || "-", angkatan || 2024],
      );
      await client.query(
        `insert into akun (login_key, password_hash, mahasiswa_nrp)
         values ($1::varchar, $2, $1::char(10))`,
        [nrp, hash],
      );
    });
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia");
  return { ok: `Mahasiswa ${nama} ditambahkan. Kata sandi awal ${DEFAULT_PASSWORD}.` };
}

export async function tambahJuriAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  await requireRole("panitia");
  const nama = String(formData.get("nama_juri") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const asal = String(formData.get("asal") ?? "dosen");
  const keahlian = String(formData.get("keahlian") ?? "").trim();

  if (!nama || !email) return { error: "Lengkapi nama dan email juri." };

  try {
    const hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
    await withTransaction(async (client) => {
      const juri = await client.query<{ juri_id: number }>(
        `insert into juri (nama_juri, email, asal, keahlian)
         values ($1, $2, $3, $4) returning juri_id`,
        [nama, email, asal, keahlian || null],
      );
      await client.query(
        `insert into akun (login_key, password_hash, juri_id)
         values ($1, $2, $3)`,
        [email, hash, juri.rows[0].juri_id],
      );
    });
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia");
  return { ok: `Juri ${nama} ditambahkan. Kata sandi awal ${DEFAULT_PASSWORD}.` };
}

export async function tambahSponsorAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  await requireRole("panitia");
  const nama = String(formData.get("nama_perusahaan") ?? "").trim();
  const bidang = String(formData.get("bidang_industri") ?? "").trim();
  const email = String(formData.get("kontak_email") ?? "").trim().toLowerCase();

  if (!nama || !email) return { error: "Lengkapi nama dan email sponsor." };

  try {
    await queryOne(
      `insert into sponsor (nama_perusahaan, bidang_industri, kontak_email)
       values ($1, $2, $3) returning sponsor_id`,
      [nama, bidang || null, email],
    );
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia");
  return { ok: `Sponsor ${nama} ditambahkan.` };
}
