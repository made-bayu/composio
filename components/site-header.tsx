import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { roleLabel, type SessionUser } from "@/lib/auth";

export function SiteHeader({ session }: { session: SessionUser | null }) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-pale-sage">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group">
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
