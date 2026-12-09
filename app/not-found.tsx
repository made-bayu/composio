import Link from "next/link";
import { PageShell } from "@/components/ui";

export default function NotFound() {
  return (
    <PageShell size="sm">
      <div className="py-16 text-center">
        <p className="font-mono-data text-sm text-pale-sage/50">404</p>
        <h1 className="font-display text-3xl font-bold text-white mt-2">
          Halaman tidak ditemukan
        </h1>
        <p className="text-sm text-pale-sage/60 mt-2">
          Alamat yang Anda buka tidak tersedia atau Anda tidak memiliki akses.
        </p>
        <Link
          href="/"
          className="inline-block mt-6 px-4 py-2 rounded-ui bg-emerald-action text-white text-sm font-semibold hover:bg-mint"
        >
          Kembali ke beranda
        </Link>
      </div>
    </PageShell>
  );
}
