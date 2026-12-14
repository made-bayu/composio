"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { dbMessage } from "@/lib/db";
import {
  createPeserta,
  createTahap,
  deletePeserta,
  deleteTahap,
  inputHasil,
  updatePeserta,
  updateTahap,
  verifikasiPembayaran,
  type PesertaInput,
  type TahapInput,
} from "@/lib/queries/panitia";

export type PanitiaState = { error?: string; ok?: string };

const DEFAULT_PASSWORD = "composio123";

function readPeserta(formData: FormData): PesertaInput {
  return {
    nama_peserta: String(formData.get("nama_peserta") ?? "").trim(),
    asal_sekolah: String(formData.get("asal_sekolah") ?? "").trim(),
    email: String(formData.get("email") ?? "")
      .trim()
      .toLowerCase(),
    no_telepon: String(formData.get("no_telepon") ?? "").trim(),
    username_tlx: String(formData.get("username_tlx") ?? "")
      .trim()
      .toLowerCase(),
  };
}

function readTahap(formData: FormData): TahapInput {
  return {
    nama_tahap: String(formData.get("nama_tahap") ?? "").trim(),
    mode_pelaksanaan: (String(formData.get("mode_pelaksanaan") ?? "Online") === "Offline"
      ? "Offline"
      : "Online") as "Online" | "Offline",
    biaya_pendaftaran: String(formData.get("biaya_pendaftaran") ?? "0").trim() || "0",
    kuota_lolos: Number(formData.get("kuota_lolos") ?? 0),
    tanggal_mulai: String(formData.get("tanggal_mulai") ?? "").trim(),
    tanggal_selesai: String(formData.get("tanggal_selesai") ?? "").trim(),
  };
}

/* -------------------------------------------------------------------------
 * Pembayaran -> stored procedure sp_verifikasi_pembayaran
 * The trigger trg_pembayaran_sinkron_status then updates pendaftaran.
 * ---------------------------------------------------------------------- */
export async function verifikasiAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  const session = await requireRole("panitia");
  const idPembayaran = Number(formData.get("id_pembayaran"));
  const status = String(formData.get("status") ?? "");

  if (!session.panitiaId) return { error: "Sesi panitia tidak valid." };
  if (!["Pending", "Lunas", "Ditolak"].includes(status)) {
    return { error: "Status verifikasi tidak valid." };
  }

  try {
    await verifikasiPembayaran(idPembayaran, session.panitiaId, status as "Pending" | "Lunas" | "Ditolak");
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia/pembayaran");
  revalidatePath("/panitia");
  return { ok: `Pembayaran ditandai ${status}.` };
}

/* -------------------------------------------------------------------------
 * Hasil / skor. Triggers reject scores for unpaid registrations.
 * ---------------------------------------------------------------------- */
export async function inputSkorAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  const session = await requireRole("panitia");
  const idPendaftaran = Number(formData.get("id_pendaftaran"));
  const skor = Number(formData.get("skor"));

  if (!session.panitiaId) return { error: "Sesi panitia tidak valid." };
  if (!idPendaftaran) return { error: "Pendaftaran tidak valid." };
  if (!Number.isFinite(skor) || skor < 0 || skor > 100) {
    return { error: "Skor harus berada pada rentang 0 sampai 100." };
  }

  try {
    await inputHasil(idPendaftaran, session.panitiaId, skor);
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia/hasil");
  revalidatePath("/panitia");
  return { ok: "Skor tersimpan dan klasemen diperbarui." };
}

/* -------------------------------------------------------------------------
 * Master: peserta (also creates the login account in one transaction)
 * ---------------------------------------------------------------------- */
export async function simpanPesertaAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  await requireRole("panitia");
  const id = Number(formData.get("id_peserta") ?? 0);
  const input = readPeserta(formData);

  if (!input.nama_peserta || !input.asal_sekolah) {
    return { error: "Nama peserta dan asal sekolah wajib diisi." };
  }
  if (!input.email.includes("@")) {
    return { error: "Format email tidak valid." };
  }
  if (!input.no_telepon) {
    return { error: "Nomor telepon wajib diisi." };
  }
  if (!input.username_tlx) {
    return { error: "Username TLX wajib diisi." };
  }
  if (!/^[a-z0-9][a-z0-9._]{2,29}$/.test(input.username_tlx)) {
    return {
      error:
        "Username TLX hanya boleh huruf kecil, angka, titik, dan garis bawah (3–30 karakter, diawali huruf/angka).",
    };
  }

  try {
    if (id) {
      await updatePeserta(id, input);
    } else {
      const hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
      await createPeserta(input, hash);
    }
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia/peserta");
  return {
    ok: id
      ? "Data peserta diperbarui."
      : `Peserta ditambahkan. Kata sandi awal ${DEFAULT_PASSWORD}.`,
  };
}

export async function hapusPesertaAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  await requireRole("panitia");
  const id = Number(formData.get("id_peserta"));

  try {
    await deletePeserta(id);
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia/peserta");
  return { ok: "Peserta dihapus." };
}

/* -------------------------------------------------------------------------
 * Master: tahap lomba
 * ---------------------------------------------------------------------- */
export async function simpanTahapAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  await requireRole("panitia");
  const id = Number(formData.get("id_tahap") ?? 0);
  const input = readTahap(formData);

  if (!input.nama_tahap) return { error: "Nama tahap wajib diisi." };
  if (!input.tanggal_mulai || !input.tanggal_selesai) {
    return { error: "Tanggal mulai dan selesai wajib diisi." };
  }
  if (input.tanggal_selesai < input.tanggal_mulai) {
    return { error: "Tanggal selesai tidak boleh sebelum tanggal mulai." };
  }
  if (!Number.isFinite(input.kuota_lolos) || input.kuota_lolos < 0) {
    return { error: "Kuota lolos tidak valid." };
  }

  try {
    if (id) {
      await updateTahap(id, input);
    } else {
      await createTahap(input);
    }
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia/tahap");
  revalidatePath("/tahap");
  revalidatePath("/");
  return { ok: id ? "Tahap diperbarui." : "Tahap ditambahkan." };
}

export async function hapusTahapAction(
  _prev: PanitiaState,
  formData: FormData,
): Promise<PanitiaState> {
  await requireRole("panitia");
  const id = Number(formData.get("id_tahap"));

  try {
    await deleteTahap(id);
  } catch (error) {
    return { error: dbMessage(error) };
  }

  revalidatePath("/panitia/tahap");
  revalidatePath("/tahap");
  return { ok: "Tahap dihapus." };
}
