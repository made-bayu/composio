"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/panitia", label: "Ringkasan" },
  { href: "/panitia/pendaftaran", label: "Pendaftaran" },
  { href: "/panitia/pembayaran", label: "Pembayaran" },
  { href: "/panitia/hasil", label: "Hasil & Klasemen" },
  { href: "/panitia/peserta", label: "Peserta" },
  { href: "/panitia/tahap", label: "Tahap Lomba" },
  { href: "/panitia/laporan", label: "Laporan" },
];

export function PanitiaNav() {
  const pathname = usePathname();

  return (
    <nav className="space-y-1 p-2">
      {NAV.map((item) => {
        const aktif =
          item.href === "/panitia"
            ? pathname === "/panitia"
            : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={aktif ? "page" : undefined}
            className={`flex items-center justify-between gap-2 rounded-ui px-3 py-2.5 text-sm font-semibold transition-colors ${
              aktif
                ? "bg-mint/10 text-mint border border-mint/25"
                : "border border-transparent text-pale-sage/70 hover:bg-white/5 hover:text-white"
            }`}
          >
            {item.label}
            {aktif ? <span className="h-1.5 w-1.5 rounded-full bg-mint" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
