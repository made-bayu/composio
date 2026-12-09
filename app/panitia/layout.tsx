import Link from "next/link";
import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { WindowFrame } from "@/components/window-frame";

const nav = [
  { href: "/panitia", label: "Ringkasan & Laporan" },
  { href: "/panitia/tim", label: "Tim & Verifikasi" },
  { href: "/panitia/babak", label: "Manajemen Babak" },
  { href: "/panitia/master", label: "Data Master" },
];

export default async function PanitiaLayout({ children }: { children: ReactNode }) {
  await requireRole("panitia");

  return (
    <div className="relative min-h-[70vh] bg-pine text-mist">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-grid-tiles opacity-60"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3">
          <div className="lg:sticky lg:top-20">
            <WindowFrame title="panel-panitia">
              <div className="px-4 py-3 border-b border-hunter/40">
                <p className="font-display font-bold text-white text-base">
                  Panel Panitia
                </p>
                <p className="text-xs text-soft-mint/70">Composio</p>
              </div>
              <nav className="space-y-1 p-2">
                {nav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block px-3 py-2.5 rounded-ui text-sm font-semibold text-pale-sage/70 hover:bg-white/5 hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </WindowFrame>
          </div>
        </aside>
        <section className="lg:col-span-9">{children}</section>
      </div>
    </div>
  );
}
