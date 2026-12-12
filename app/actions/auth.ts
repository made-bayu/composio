"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { createSession, destroySession, homeFor, type Role } from "@/lib/auth";
import { findAkun, touchLogin } from "@/lib/queries/auth";

export async function loginAction(formData: FormData): Promise<void> {
  const loginKey = String(formData.get("login_key") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  if (!loginKey || !password) {
    redirect("/login?error=" + encodeURIComponent("Isi email atau nama pengguna dan kata sandi."));
  }

  const akun = await findAkun(loginKey);
  if (!akun) {
    redirect("/login?error=" + encodeURIComponent("Akun tidak ditemukan."));
  }

  const ok = await bcrypt.compare(password, akun.password_hash);
  if (!ok) {
    redirect("/login?error=" + encodeURIComponent("Kata sandi salah."));
  }

  if (!akun.is_active) {
    redirect("/login?error=" + encodeURIComponent("Akun tidak aktif."));
  }

  const role: Role = akun.peserta_id ? "peserta" : "panitia";

  await touchLogin(akun.akun_id);
  await createSession({
    akunId: akun.akun_id,
    loginKey: akun.login_key,
    role,
    displayName: akun.display_name,
    pesertaId: akun.peserta_id,
    panitiaId: akun.panitia_id,
  });

  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "";
  redirect(safeNext || homeFor(role));
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}
