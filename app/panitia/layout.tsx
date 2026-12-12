import Link from "next/link";
import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { PanitiaNav } from "@/components/panitia-nav";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";

export default async function PanitiaLayout({ children }: { children: ReactNode }) {
  const session = await requireRole("panitia");

  return (
    <div className="relative min-h-[70vh] bg-pine text-mist">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-grid-tiles opacity-60"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3">
          <div className="lg:sticky lg:top-20 space-y-4">
            <WindowFrame title="panel-panitia">
              <div className="px-4 py-3 border-b border-hunter/40">
                <p className="font-display font-bold text-white text-base">
                  Panel Panitia
                </p>
                <p className="text-xs text-soft-mint/70">{session.displayName}</p>
              </div>
              <PanitiaNav />
            </WindowFrame>

            <WindowFrame title="publik">
              <div className="p-2">
                <Link
                  href="/tahap"
                  className="block rounded-ui px-3 py-2.5 text-sm font-semibold text-pale-sage/70 hover:bg-white/5 hover:text-white"
                >
                  Lihat halaman tahap
                </Link>
              </div>
            </WindowFrame>
          </div>
        </aside>
        <section className="lg:col-span-9">{children}</section>
      </div>
    </div>
  );
}
