import Link from "next/link";
import type { ReactNode } from "react";
import { GAMBAR_TAHAP, getStatistikBeranda, getTahapPublik } from "@/lib/queries/public";
import { rupiah } from "@/lib/format";
import { HeroCarousel } from "@/components/hero-carousel";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";

const TEKS_TAHAP: Record<string, string> = {
  "Penyisihan Online":
    "Babak pertama dikerjakan daring: selesaikan soal algoritma dalam batas waktu. Peringkat ditentukan dari skor, lalu waktu input sebagai penentu seri.",
  "Final Offline":
    "Peserta terbaik dari penyisihan bertanding langsung di lokasi. Kuota lolos tiap babak ditetapkan panitia dan dihitung otomatis dari klasemen.",
};

type IkonLangkah = "akun" | "daftar" | "bayar" | "tanding";

const LANGKAH: { judul: string; teks: string; ikon: IkonLangkah }[] = [
  {
    judul: "Terima akun",
    teks: "Panitia membuatkan akun peserta. Masuk dengan email yang terdaftar di sekolahmu.",
    ikon: "akun",
  },
  {
    judul: "Daftar tahap",
    teks: "Pilih Penyisihan Online atau Final Offline (bila sudah lolos). Satu tahap hanya bisa didaftar sekali.",
    ikon: "daftar",
  },
  {
    judul: "Bayar & verifikasi",
    teks: "Bayar biaya tahap melalui transfer, e-wallet, atau virtual account. Panitia memverifikasi pembayaranmu.",
    ikon: "bayar",
  },
  {
    judul: "Bertanding & skor",
    teks: "Ikuti babak sesuai jadwal. Skor diinput panitia dan langsung tampil di klasemen.",
    ikon: "tanding",
  },
];

const FAQ: { tanya: string; jawab: string }[] = [
  {
    tanya: "Apakah lombanya perorangan atau tim?",
    jawab:
      "Perorangan. Setiap siswa/i SMA mendaftar sebagai peserta dan mengikuti tahap atas namanya sendiri.",
  },
  {
    tanya: "Berapa tahap yang harus diikuti?",
    jawab:
      "Dua tahap: Penyisihan Online lalu Final Offline. Final hanya terbuka bagi peserta yang peringkatnya masuk kuota lolos penyisihan.",
  },
  {
    tanya: "Bagaimana pembayaran diverifikasi?",
    jawab:
      "Setelah memilih metode pembayaran di dasbor, panitia memeriksa dan mengubah status menjadi Lunas. Status pendaftaran ikut berubah otomatis.",
  },
  {
    tanya: "Apakah skor bisa diinput sebelum membayar?",
    jawab:
      "Tidak. Basis data menolak input skor untuk pendaftaran yang belum berstatus Lunas dan Terdaftar.",
  },
];

function StepIcon({ kind }: { kind: IkonLangkah }) {
  const paths: Record<IkonLangkah, ReactNode> = {
    akun: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="9" cy="11" r="2.2" />
        <path d="M5.8 16.4c.5-1.6 1.7-2.4 3.2-2.4s2.7.8 3.2 2.4" />
        <path d="M15 10h4M15 13.5h4" />
      </>
    ),
    daftar: (
      <>
        <path d="M7 3h10a1 1 0 0 1 1 1v16l-6-3-6 3V4a1 1 0 0 1 1-1Z" />
        <path d="M9.5 8h5M9.5 11.5h5" />
      </>
    ),
    bayar: (
      <>
        <rect x="3" y="6" width="18" height="13" rx="2" />
        <path d="M3 10h18" />
        <path d="M7 15h4" />
      </>
    ),
    tanding: (
      <>
        <path d="m8 4 8 16M16 4 8 20" />
        <circle cx="12" cy="12" r="2.2" />
      </>
    ),
  };

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[kind]}
    </svg>
  );
}

function StatTile({ label, value, hint }: { label: string; value: ReactNode; hint: string }) {
  return (
    <div className="rounded-md border border-hunter/40 bg-white/[0.02] p-4">
      <div className="text-xs text-pale-sage/50">{label}</div>
      <div className="mt-1 font-mono-data text-2xl font-bold text-white">{value}</div>
      <div className="mt-1 text-xs text-pale-sage/40">{hint}</div>
    </div>
  );
}

export default async function HomePage() {
  const [tahap, stat] = await Promise.all([getTahapPublik(), getStatistikBeranda()]);

  return (
    <div className="relative bg-pine text-mist">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid-tiles opacity-60" />

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-2 rounded-ui border border-hunter/60 bg-white/[0.04] px-3 py-1 text-xs text-pale-sage/80">
            <span className="h-2 w-2 rounded-full bg-mint" />
            Kompetisi pemrograman · {tahap.length} tahap lomba
          </span>
          <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Compete. Compose. Commit.
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-pale-sage/70 sm:text-base">
            Composio adalah lomba Competitive Programming untuk siswa/i SMA. Dua babak:
            Penyisihan Online, lalu Final Offline bagi peserta yang masuk kuota lolos.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/login"
              className="rounded-ui bg-emerald-action px-5 py-2.5 text-sm font-semibold text-white hover:bg-mint"
            >
              Masuk ke Dasbor
            </Link>
            <Link
              href="/tahap"
              className="rounded-ui border border-hunter/60 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-mist hover:bg-white/[0.08]"
            >
              Lihat Tahap
            </Link>
          </div>
        </div>

        <div className="mt-10 sm:mt-12">
          <HeroCarousel
            items={tahap.map((t) => ({
              id_tahap: t.id_tahap,
              nama_tahap: t.nama_tahap,
              mode_pelaksanaan: t.mode_pelaksanaan,
              teks: TEKS_TAHAP[t.nama_tahap] ?? "Tahap lomba pada edisi ini.",
              biaya_pendaftaran: t.biaya_pendaftaran,
              kuota_lolos: t.kuota_lolos,
              pendaftar: t.jumlah_pendaftar,
              terdaftar: t.jumlah_terdaftar,
              tanggal_mulai: t.tanggal_mulai,
              gambar: GAMBAR_TAHAP,
            }))}
          />
        </div>

        <div className="mt-8 space-y-8">
          <WindowFrame title="cara-mengikuti">
            <div className="p-5 sm:p-6">
              <div className="mb-5 flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Cara Mengikuti</h2>
                  <p className="mt-1 text-sm text-pale-sage/60">
                    Empat langkah dari akun sampai klasemen.
                  </p>
                </div>
                <Link
                  href="/login"
                  className="shrink-0 text-sm font-semibold text-mint hover:text-pale-sage"
                >
                  Mulai →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {LANGKAH.map((l, i) => (
                  <div
                    key={l.judul}
                    className="rounded-md border border-hunter/40 bg-white/[0.02] p-4"
                  >
                    <div className="flex items-start justify-between">
                      <span className="font-mono-data text-[11px] text-soft-mint/60">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="text-mint/70">
                        <StepIcon kind={l.ikon} />
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-mist">{l.judul}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-pale-sage/60">{l.teks}</p>
                  </div>
                ))}
              </div>
            </div>
          </WindowFrame>

          <WindowFrame title="format-lomba">
            <div className="p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="font-display text-xl font-bold text-white">Format Lomba</h2>
                <p className="mt-1 text-sm text-pale-sage/60">
                  Setiap tahap punya biaya pendaftaran dan kuota lolos sendiri.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {tahap.map((t) => (
                  <div key={t.id_tahap} className="rounded-md border border-hunter/40 bg-white/[0.02] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-mist">{t.nama_tahap}</h3>
                      <span className="rounded-[4px] border border-hunter/50 px-2 py-0.5 text-[10px] font-semibold uppercase text-soft-mint/70">
                        {t.mode_pelaksanaan}
                      </span>
                    </div>
                    <dl className="mt-3 space-y-1.5 text-xs text-pale-sage/60">
                      <div className="flex justify-between gap-3">
                        <dt>Biaya</dt>
                        <dd className="font-mono-data text-pale-sage/90">
                          {rupiah(t.biaya_pendaftaran)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>Kuota lolos</dt>
                        <dd className="font-mono-data text-pale-sage/90">{t.kuota_lolos} peserta</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>Pendaftar</dt>
                        <dd className="font-mono-data text-pale-sage/90">
                          {t.jumlah_terdaftar} terdaftar
                        </dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>
            </div>
          </WindowFrame>

          <WindowFrame title="faq">
            <div className="p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="font-display text-xl font-bold text-white">FAQ</h2>
                <p className="mt-1 text-sm text-pale-sage/60">
                  Pertanyaan seputar akun, pembayaran, dan kelolosan.
                </p>
              </div>

              <div className="divide-y divide-hunter/40 border-y border-hunter/40">
                {FAQ.map((f) => (
                  <details key={f.tanya} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-sm font-semibold text-mist [&::-webkit-details-marker]:hidden">
                      {f.tanya}
                      <span
                        aria-hidden
                        className="grid h-5 w-5 shrink-0 place-items-center rounded-[4px] border border-hunter/60 text-pale-sage/60 transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <p className="pb-4 pr-8 text-sm leading-relaxed text-pale-sage/60">
                      {f.jawab}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </WindowFrame>

          <WindowFrame title="ringkasan">
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3 sm:p-6">
              <StatTile label="Total peserta" value={stat.jumlah_peserta} hint="Akun peserta terdaftar" />
              <StatTile
                label="Total pendaftaran"
                value={stat.jumlah_pendaftaran}
                hint="Lintas dua tahap"
              />
              <StatTile
                label="Omzet terverifikasi"
                value={rupiah(stat.omzet_lunas)}
                hint="Pembayaran berstatus Lunas"
              />
            </div>
          </WindowFrame>
        </div>
      </div>
    </div>
  );
}
