"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import type { SessionUser } from "@/lib/auth";
import { homeFor, roleLabel } from "@/lib/roles";

function inisial(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  const letters = parts.map((p) => p[0] ?? "").join("");
  return (letters || "?").toUpperCase();
}

function navClass(active: boolean, dark: boolean): string {
  const base =
    "inline-flex h-9 items-center px-3 rounded-ui text-sm font-semibold transition-colors";
  if (dark) {
    return `${base} ${
      active ? "bg-white/10 text-white" : "text-pale-sage/70 hover:bg-white/5 hover:text-white"
    }`;
  }
  return `${base} ${
    active ? "bg-mist text-pine" : "text-hunter hover:bg-mist/50 hover:text-pine"
  }`;
}

export function SiteHeader({ session }: { session: SessionUser | null }) {
  const pathname = usePathname();
  const diDasbor = /^\/(peserta|juri|panitia)(\/|$)/.test(pathname);
  const gelap = pathname === "/";

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur ${
        gelap ? "border-hunter/50 bg-pine" : "border-pale-sage bg-white/95"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3 sm:gap-6">
        {/* Brand: always returns to Beranda */}
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <Image
            src="/composio-mark.jpg"
            alt=""
            width={36}
            height={36}
            priority
            className="w-9 h-9 rounded-ui border border-hunter object-cover shrink-0"
          />
          <span>
            <span
              className={`block font-display font-bold text-lg leading-none tracking-tight ${
                gelap ? "text-white" : "text-pine"
              }`}
            >
              Composio
            </span>
            <span
              className={`hidden sm:block text-xs font-medium mt-0.5 ${
                gelap ? "text-pale-sage/50" : "text-hunter"
              }`}
            >
              Compete. Compose. Commit.
            </span>
          </span>
        </Link>

        {/* Public navigation only. Dashboard pages have no Beranda/Cabang. */}
        {diDasbor ? null : (
          <nav aria-label="Navigasi utama" className="flex items-center gap-1">
            <Link
              href="/"
              className={`${navClass(pathname === "/", gelap)} max-sm:hidden`}
            >
              Beranda
            </Link>
            <Link href="/katalog" className={navClass(pathname === "/katalog", gelap)}>
              Cabang
            </Link>
          </nav>
        )}

        {/* Public pages: a single Dasbor shortcut. Dashboard pages: account. */}
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {session ? (
            diDasbor ? (
              <>
                <span
                  className="grid place-items-center w-9 h-9 rounded-full bg-forest text-mist text-xs font-bold shrink-0"
                  aria-hidden
                >
                  {inisial(session.displayName)}
                </span>
                <span className="hidden md:block text-right leading-tight max-w-[160px]">
                  <span
                    className={`block text-sm font-semibold truncate ${
                      gelap ? "text-mist" : "text-pine"
                    }`}
                  >
                    {session.displayName}
                  </span>
                  <span className="block text-[11px] text-hunter">
                    {roleLabel(session.role)}
                  </span>
                </span>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="inline-flex h-9 items-center px-3 rounded-ui border border-pale-sage text-sm font-semibold text-hunter hover:bg-mist/60"
                  >
                    Keluar
                  </button>
                </form>
              </>
            ) : (
              <Link
                href={homeFor(session.role)}
                className={`inline-flex h-9 items-center gap-1.5 px-4 rounded-ui border text-sm font-semibold ${
                  gelap
                    ? "border-white/15 bg-white/10 text-mist hover:bg-white/15"
                    : "border-pale-sage bg-mist text-pine hover:bg-pale-sage/50"
                }`}
              >
                Dasbor
                <span
                  aria-hidden
                  className={`hidden sm:inline ${gelap ? "text-pale-sage/50" : "text-hunter"}`}
                >
                  →
                </span>
              </Link>
            )
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center px-4 rounded-ui bg-emerald-action text-white text-sm font-semibold hover:bg-mint"
            >
              Masuk
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
