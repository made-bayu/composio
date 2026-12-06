import Link from "next/link";
import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";

const nav = [
  { href: "/panitia", label: "Ringkasan & Laporan" },
  { href: "/panitia/tim", label: "Tim & Verifikasi" },
  { href: "/panitia/babak", label: "Manajemen Babak" },
  { href: "/panitia/master", label: "Data Master" },
];

export default async function PanitiaLayout({ children }: { children: ReactNode }) {
  await requireRole("panitia");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <aside className="lg:col-span-3">
        <div className="bg-forest text-mist rounded-ui border border-hunter p-4 space-y-1.5 lg:sticky lg:top-20">
          <div className="px-3 py-2 border-b border-hunter mb-2">
            <p className="font-display font-bold text-white text-base">Panel Panitia</p>
            <p className="text-xs text-soft-mint">Composio</p>
          </div>
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block px-3 py-2.5 rounded-ui text-sm font-semibold text-pale-sage hover:bg-hunter/40 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </aside>
      <section className="lg:col-span-9">{children}</section>
    </div>
  );
}
