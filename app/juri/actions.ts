"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { dbMessage, queryOne } from "@/lib/db";

export type SkorState = { error?: string; ok?: boolean };

export async function simpanSkorAction(
  _prev: SkorState,
  formData: FormData,
): Promise<SkorState> {
  const session = await requireRole("juri");
  const juriId = session.juriId as number;
  const partisipasiId = Number(formData.get("partisipasi_id"));
  const skor = Number(formData.get("skor"));
  const catatan = String(formData.get("catatan") ?? "").trim() || null;

  if (!partisipasiId) return { error: "Partisipasi tidak valid." };
  if (Number.isNaN(skor) || skor < 0 || skor > 100) {
    return { error: "Skor harus 0 sampai 100." };
  }

  try {
    const sudah = await queryOne<{ ada: boolean }>(
      `select exists (
         select 1 from penilaian
          where partisipasi_id = $1 and juri_id = $2
       ) as ada`,
      [partisipasiId, juriId],
    );

    if (sudah?.ada) {
      await queryOne(
        `update penilaian set skor = $3, catatan = $4
          where partisipasi_id = $1 and juri_id = $2
          returning partisipasi_id`,
        [partisipasiId, juriId, skor, catatan],
      );
    } else {
      await queryOne(
        `insert into penilaian (partisipasi_id, juri_id, skor, catatan)
         values ($1, $2, $3, $4) returning partisipasi_id`,
        [partisipasiId, juriId, skor, catatan],
      );
    }
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/juri");
  return { ok: true };
}
