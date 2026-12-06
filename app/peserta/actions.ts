"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { dbMessage, withTransaction } from "@/lib/db";

export type FormState = { error?: string; ok?: boolean };

export async function daftarTimAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole("mahasiswa");
  const nrp = session.mahasiswaNrp as string;

  const cabangId = Number(formData.get("cabang_id"));
  const namaTim = String(formData.get("nama_tim") ?? "").trim();
  const anggota = formData
    .getAll("anggota")
    .map((v) => String(v).trim())
    .filter(Boolean);

  const semua = Array.from(new Set([nrp, ...anggota]));

  if (!cabangId) return { error: "Pilih cabang lomba." };
  if (namaTim.length < 3) return { error: "Nama tim minimal 3 karakter." };
  if (semua.length < 2) return { error: "Tambahkan minimal satu anggota lain." };

  try {
    await withTransaction(async (client) => {
      const tim = await client.query<{ tim_id: number }>(
        `insert into tim (cabang_id, ketua_nrp, nama_tim)
         values ($1, $2, $3) returning tim_id`,
        [cabangId, nrp, namaTim],
      );
      const timId = tim.rows[0].tim_id;

      for (const anggotaNrp of semua) {
        await client.query(
          `insert into anggota_tim (tim_id, nrp, cabang_id) values ($1, $2, $3)`,
          [timId, anggotaNrp, cabangId],
        );
      }
    });
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/peserta");
  redirect("/peserta");
}

export async function kirimPembayaranAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole("mahasiswa");
  const timId = Number(formData.get("tim_id"));
  const jumlah = Number(formData.get("jumlah"));
  const metode = String(formData.get("metode") ?? "transfer");
  const buktiUrl = String(formData.get("bukti_url") ?? "").trim();

  if (!buktiUrl) return { error: "Tautan bukti pembayaran wajib diisi." };
  if (!jumlah || jumlah <= 0) return { error: "Nominal tidak valid." };

  try {
    await withTransaction(async (client) => {
      const owner = await client.query<{ ok: boolean }>(
        `select exists (
           select 1 from anggota_tim where tim_id = $1 and nrp = $2
         ) as ok`,
        [timId, session.mahasiswaNrp],
      );
      if (!owner.rows[0]?.ok) {
        throw new Error("Anda bukan anggota tim ini.");
      }
      await client.query(
        `insert into pembayaran (tim_id, jumlah, metode, bukti_url)
         values ($1, $2, $3, $4)`,
        [timId, jumlah, metode, buktiUrl],
      );
    });
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/peserta");
  return { ok: true };
}

export async function kirimSubmisiAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireRole("mahasiswa");
  const partisipasiId = Number(formData.get("partisipasi_id"));
  const bahasaId = Number(formData.get("bahasa_id"));
  const kodeSoal = String(formData.get("kode_soal") ?? "").trim() || null;
  const repoUrl = String(formData.get("repo_url") ?? "").trim() || null;

  if (!partisipasiId || !bahasaId) {
    return { error: "Pilih bahasa pemrograman." };
  }
  if (!kodeSoal && !repoUrl) {
    return { error: "Isi kode soal atau tautan repositori." };
  }

  try {
    await withTransaction(async (client) => {
      await client.query(
        `insert into submisi (partisipasi_id, bahasa_id, kode_soal, repo_url)
         values ($1, $2, $3, $4)`,
        [partisipasiId, bahasaId, kodeSoal, repoUrl],
      );
    });
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/peserta");
  return { ok: true };
}
