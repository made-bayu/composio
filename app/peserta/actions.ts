"use server";

import { redirect } from "next/navigation";
import { dbMessage } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { daftarTahap, simpanMetodePembayaran } from "@/lib/queries/peserta";

const METODE = ["transfer", "e-wallet", "virtual-account"];

export async function daftarAction(formData: FormData): Promise<void> {
  const session = await requireRole("peserta");
  const idTahap = Number(formData.get("id_tahap"));

  if (!session.pesertaId) redirect("/login");
  if (!idTahap) {
    redirect("/peserta/daftar?error=" + encodeURIComponent("Pilih tahap terlebih dahulu."));
  }

  let idPendaftaran: number | null = null;
  try {
    idPendaftaran = await daftarTahap(session.pesertaId, idTahap);
  } catch (error) {
    redirect("/peserta/daftar?error=" + encodeURIComponent(dbMessage(error)));
  }

  redirect(`/peserta/pembayaran/${idPendaftaran}`);
}

export async function bayarAction(formData: FormData): Promise<void> {
  const session = await requireRole("peserta");
  const idPendaftaran = Number(formData.get("id_pendaftaran"));
  const metode = String(formData.get("metode") ?? "");

  if (!session.pesertaId) redirect("/login");
  if (!idPendaftaran || !METODE.includes(metode)) {
    redirect(
      `/peserta/pembayaran/${idPendaftaran}?error=` +
        encodeURIComponent("Pilih metode pembayaran yang valid."),
    );
  }

  try {
    const id = await simpanMetodePembayaran(idPendaftaran, session.pesertaId, metode);
    if (!id) throw new Error("Tidak ada tagihan Pending untuk pendaftaran ini.");
  } catch (error) {
    redirect(
      `/peserta/pembayaran/${idPendaftaran}?error=` + encodeURIComponent(dbMessage(error)),
    );
  }

  redirect(`/peserta/pembayaran/${idPendaftaran}?ok=1`);
}
