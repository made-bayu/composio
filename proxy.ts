import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE = "composio_session";

const roleHome: Record<string, string> = {
  peserta: "/peserta",
  panitia: "/panitia",
};

function secret(): Uint8Array | null {
  const value = process.env.AUTH_SECRET;
  if (!value) return null;
  return new TextEncoder().encode(value);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const guarded = ["/peserta", "/panitia"];
  const allowed = guarded.find((p) => pathname === p || pathname.startsWith(p + "/"));
  if (!allowed) return NextResponse.next();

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
    if (`/${role}` !== allowed) {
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
  matcher: ["/peserta/:path*", "/panitia/:path*"],
};
