import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { homeFor, roleLabel, type Role } from "@/lib/roles";

export { homeFor, roleLabel };
export type { Role };

export type SessionUser = {
  akunId: number;
  loginKey: string;
  role: Role;
  displayName: string;
  pesertaId: number | null;
  panitiaId: number | null;
};

const COOKIE = "composio_session";
const MAX_AGE = 60 * 60 * 8; // 8 hours

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value) {
    throw new Error("AUTH_SECRET is not set");
  }
  return new TextEncoder().encode(value);
}

export async function createSession(user: SessionUser): Promise<void> {
  const token = await new SignJWT({
    role: user.role,
    loginKey: user.loginKey,
    displayName: user.displayName,
    pesertaId: user.pesertaId,
    panitiaId: user.panitiaId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.akunId))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());

  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret());
    const role = payload.role as Role;
    if (role !== "peserta" && role !== "panitia") return null;
    return {
      akunId: Number(payload.sub),
      loginKey: String(payload.loginKey ?? ""),
      role,
      displayName: String(payload.displayName ?? ""),
      pesertaId: payload.pesertaId == null ? null : Number(payload.pesertaId),
      panitiaId: payload.panitiaId == null ? null : Number(payload.panitiaId),
    };
  } catch {
    return null;
  }
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireRole(role: Role): Promise<SessionUser> {
  const session = await requireSession();
  if (session.role !== role) redirect(homeFor(session.role));
  return session;
}
