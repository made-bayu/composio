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

function navClass(active: boolean): string {
  const base =
    "inline-flex h-9 items-center px-3 rounded-ui text-sm font-semibold transition-colors";
  return `${base} ${
    active
      ? "bg-white/10 text-white"
      : "text-pale-sage/70 hover:bg-white/5 hover:text-white"
  }`;
}

export function SiteHeader({ session }: { session: SessionUser | null }) {
  const pathname = usePathname();
  const diDasbor = /^\/(peserta|panitia)(\/|$)/.test(pathname);

  return (
    <header className="sticky top-0 z-40 border-b border-hunter/50 bg-pine/95 backdrop-blur">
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
            <span className="block font-display font-bold text-lg leading-none tracking-tight text-white">
              Composio
            </span>
            <span className="hidden sm:block text-xs font-medium mt-0.5 text-pale-sage/50">
              Compete. Compose. Commit.
            </span>
          </span>
        </Link>

        {/* Public navigation only. Panitia dashboards get a Tahap shortcut. */}
        {diDasbor && session?.role === "panitia" ? (
          <nav aria-label="Navigasi panitia" className="flex items-center gap-1">
            <Link
              href="/panitia"
              className={`${navClass(pathname === "/panitia")} max-sm:hidden`}
            >
              Dasbor
            </Link>
            <Link
              href="/panitia/tahap"
              className={navClass(pathname === "/panitia/tahap")}
            >
              Tahap
            </Link>
          </nav>
        ) : diDasbor ? null : (
          <nav aria-label="Navigasi utama" className="flex items-center gap-1">
            <Link
              href="/"
              className={`${navClass(pathname === "/")} max-sm:hidden`}
            >
              Beranda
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
                  <span className="block text-sm font-semibold truncate text-mist">
                    {session.displayName}
                  </span>
                  <span className="block text-[11px] text-pale-sage/50">
                    {roleLabel(session.role)}
                  </span>
                </span>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="inline-flex h-9 items-center px-3 rounded-ui border border-hunter/60 text-sm font-semibold text-pale-sage/70 hover:bg-white/5 hover:text-white"
                  >
                    Keluar
                  </button>
                </form>
              </>
            ) : (
              <Link
                href={homeFor(session.role)}
                className="inline-flex h-9 items-center gap-1.5 px-4 rounded-ui border border-hunter/60 bg-white/[0.06] text-sm font-semibold text-mist hover:bg-white/10"
              >
                Dasbor
                <span aria-hidden className="hidden sm:inline text-pale-sage/50">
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
