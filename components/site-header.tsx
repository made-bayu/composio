import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { roleLabel, type SessionUser } from "@/lib/auth";

export function SiteHeader({ session }: { session: SessionUser | null }) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-pale-sage">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group">
          <span className="w-9 h-9 rounded-ui bg-pine text-mint flex items-center justify-center border border-hunter shrink-0">
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 21V9" />
              <path d="M12 9C12 5 15.5 3 19 3C19 6.5 17 10 12 10" />
              <path d="M12 13C12 9.5 8.5 7.5 5 7.5C5 11 7 14 12 14" />
              <path d="M7 21h10" />
            </svg>
          </span>
          <span>
            <span className="block font-display font-bold text-lg leading-none text-pine tracking-tight">
              Composio
            </span>
            <span className="block text-xs text-hunter font-medium mt-0.5">
              Compete. Compose. Commit.
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-2">
          <Link
            href="/"
            className="px-3 py-2 text-sm font-semibold text-hunter hover:text-pine rounded-ui"
          >
            Beranda
          </Link>
          <Link
            href="/katalog"
            className="px-3 py-2 text-sm font-semibold text-hunter hover:text-pine rounded-ui"
          >
            Cabang
          </Link>

          {session ? (
            <>
              <Link
                href={
                  session.role === "mahasiswa"
                    ? "/peserta"
                    : session.role === "juri"
                      ? "/juri"
                      : "/panitia"
                }
                className="hidden sm:inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-ui bg-mist text-forest border border-pale-sage"
              >
                {roleLabel(session.role)}
              </Link>
              <span className="hidden md:inline text-sm text-hunter max-w-[160px] truncate">
                {session.displayName}
              </span>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="px-3 py-2 text-sm font-semibold rounded-ui border border-pale-sage text-hunter hover:bg-mist/60"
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
        </nav>
      </div>
    </header>
  );
}
