import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE = "composio_session";

const roleHome: Record<string, string> = {
  mahasiswa: "/peserta",
  juri: "/juri",
  panitia: "/panitia",
};

function secret(): Uint8Array | null {
  const value = process.env.AUTH_SECRET;
  if (!value) return null;
  return new TextEncoder().encode(value);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const guarded = ["/peserta", "/juri", "/panitia"];
  const needsAuth = guarded.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (!needsAuth) return NextResponse.next();

  const key = secret();
  const token = request.cookies.get(COOKIE)?.value;

  if (!key || !token) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  try {
    const { payload } = await jwtVerify(token, key);
    const role = String(payload.role ?? "");
    const allowed = guarded.find((p) => pathname === p || pathname.startsWith(p + "/"));

    if (allowed && `/${role === "mahasiswa" ? "peserta" : role}` !== allowed) {
      const url = request.nextUrl.clone();
      url.pathname = roleHome[role] ?? "/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  } catch {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/peserta/:path*", "/juri/:path*", "/panitia/:path*"],
};
