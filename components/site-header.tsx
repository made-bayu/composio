"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import type { SessionUser } from "@/lib/auth";
import { homeFor, panelLabel, roleLabel } from "@/lib/roles";

function inisial(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  const letters = parts.map((p) => p[0] ?? "").join("");
  return (letters || "?").toUpperCase();
}

function navClass(active: boolean): string {
  return `inline-flex h-9 items-center px-3 rounded-ui text-sm font-semibold transition-colors ${
    active ? "bg-mist text-pine" : "text-hunter hover:bg-mist/50 hover:text-pine"
  }`;
}

export function SiteHeader({ session }: { session: SessionUser | null }) {
  const pathname = usePathname();
  const diDasbor = /^\/(peserta|juri|panitia)(\/|$)/.test(pathname);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-pale-sage">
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
            <span className="block font-display font-bold text-lg leading-none text-pine tracking-tight">
              Composio
            </span>
            <span className="hidden sm:block text-xs text-hunter font-medium mt-0.5">
              Compete. Compose. Commit.
            </span>
          </span>
        </Link>

        {/* Public pages: Beranda + Cabang. Dashboard pages: workspace label. */}
        {diDasbor && session ? (
          <span className="flex items-center gap-2 text-sm font-semibold text-pine sm:border-l sm:border-pale-sage sm:pl-4">
            <span className="hidden sm:block w-1.5 h-1.5 rounded-full bg-mint" aria-hidden />
            {panelLabel(session.role)}
          </span>
        ) : (
          <nav aria-label="Navigasi utama" className="flex items-center gap-1">
            <Link
              href="/"
              className={`${navClass(pathname === "/")} max-sm:hidden`}
            >
              Beranda
            </Link>
            <Link href="/katalog" className={navClass(pathname === "/katalog")}>
              Cabang
            </Link>
          </nav>
        )}

        {/* Account area */}
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {session ? (
            diDasbor ? (
              <>
                <span
                  className="hidden sm:grid place-items-center w-9 h-9 rounded-full bg-forest text-mist text-xs font-bold shrink-0"
                  aria-hidden
                >
                  {inisial(session.displayName)}
                </span>
                <span className="hidden md:block text-right leading-tight max-w-[160px]">
                  <span className="block text-sm font-semibold text-pine truncate">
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
                className="inline-flex h-9 items-center gap-1.5 px-4 rounded-ui bg-mist border border-pale-sage text-sm font-semibold text-pine hover:bg-pale-sage/50"
              >
                Dasbor
                <span aria-hidden className="text-hunter">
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
