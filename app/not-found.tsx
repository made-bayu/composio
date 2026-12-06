import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center">
      <p className="font-mono-data text-sm text-hunter">404</p>
      <h1 className="font-display text-3xl font-bold text-pine mt-2">
        Halaman tidak ditemukan
      </h1>
      <p className="text-sm text-hunter mt-2">
        Alamat yang Anda buka tidak tersedia atau Anda tidak memiliki akses.
      </p>
      <Link
        href="/"
        className="inline-block mt-6 px-4 py-2 rounded-ui bg-emerald-action text-white text-sm font-semibold"
      >
        Kembali ke beranda
      </Link>
    </div>
  );
}
