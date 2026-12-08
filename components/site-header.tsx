import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { homeFor, roleLabel, type SessionUser } from "@/lib/auth";

function inisial(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  const letters = parts.map((p) => p[0] ?? "").join("");
  return (letters || "?").toUpperCase();
}

export function SiteHeader({ session }: { session: SessionUser | null }) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-pale-sage">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3 sm:gap-6">
        {/* Brand */}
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

        {/* Public navigation */}
        <nav aria-label="Navigasi utama" className="flex items-center gap-1">
          <Link
            href="/"
            className="hidden sm:inline-flex px-3 py-2 text-sm font-semibold text-hunter hover:text-pine rounded-ui"
          >
            Beranda
          </Link>
          <Link
            href="/katalog"
            className="px-2 sm:px-3 py-2 text-sm font-semibold text-hunter hover:text-pine rounded-ui"
          >
            Cabang
          </Link>
        </nav>

        {/* Account area: separated from the public navigation */}
        <div className="ml-auto flex items-center gap-1.5 sm:gap-3 sm:border-l sm:border-pale-sage sm:pl-4">
          {session ? (
            <>
              <Link
                href={homeFor(session.role)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-ui bg-mist border border-pale-sage text-sm font-semibold text-pine hover:bg-pale-sage/50"
              >
                <span className="hidden sm:inline text-[11px] uppercase tracking-wide text-hunter">
                  {roleLabel(session.role)}
                </span>
                Dasbor
              </Link>

              <span
                className="hidden sm:grid place-items-center w-8 h-8 rounded-full bg-forest text-mist text-xs font-bold shrink-0"
                aria-hidden
              >
                {inisial(session.displayName)}
              </span>

              <span className="hidden md:block text-right leading-tight max-w-[150px]">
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
                  className="px-2.5 sm:px-3 py-2 text-sm font-semibold rounded-ui border border-pale-sage text-hunter hover:bg-mist/60"
                >
                  Keluar
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-semibold rounded-ui bg-emerald-action text-white hover:bg-mint"
            >
              Masuk
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
