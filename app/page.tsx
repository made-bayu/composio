import Link from "next/link";
import type { ReactNode } from "react";
import { GAMBAR_TAHAP, getStatistikBeranda, getTahapPublik } from "@/lib/queries/public";
import { HeroCarousel } from "@/components/hero-carousel";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";

const TEKS_TAHAP: Record<string, string> = {
  "Penyisihan Online":
    "Babak pertama dikerjakan daring: selesaikan soal algoritma dalam batas waktu. Peringkat ditentukan dari skor, lalu waktu input sebagai penentu seri.",
  "Final Offline":
    "Peserta terbaik dari penyisihan bertanding langsung di lokasi. Kuota lolos tiap babak ditetapkan panitia dan dihitung otomatis dari klasemen.",
};

type IkonLangkah = "akun" | "dokumen" | "tanding" | "tunggu" | "bayar" | "piala";

const LANGKAH: { judul: string; teks: string; ikon: IkonLangkah }[] = [
  {
    judul: "Daftar dan bikin akun",
    teks: "Isi data peserta, lalu masuk dengan email yang kamu daftarkan.",
    ikon: "akun",
  },
  {
    judul: "Masukkan dokumen dan username TLX",
    teks: "Lengkapi dokumen yang diminta dan catat username TLX-mu. Satu username untuk satu peserta.",
    ikon: "dokumen",
  },
  {
    judul: "Bertanding di babak penyisihan",
    teks: "Kerjakan soal Penyisihan Online di TLX sesuai jadwal. Skor masuk klasemen otomatis.",
    ikon: "tanding",
  },
  {
    judul: "Menunggu pengumuman final",
    teks: "Panitia menetapkan peringkat dan kuota lolos. Status kelolosanmu muncul di dasbor.",
    ikon: "tunggu",
  },
  {
    judul: "Bayar dan daftar ulang final",
    teks: "Peserta yang lolos membayar biaya babak final lalu mendaftar ulang lewat dasbor.",
    ikon: "bayar",
  },
  {
    judul: "Bertanding di final",
    teks: "Bagi yang lolos, babak final digelar offline. Juara diumumkan dari klasemen akhir.",
    ikon: "piala",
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
    tanya: "Di mana soal dikerjakan?",
    jawab:
      "Di TLX (tlx.toki.id). Karena itu setiap peserta wajib punya akun TLX; username-nya dicatat panitia saat mendaftar agar submisimu bisa dicocokkan.",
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
    dokumen: (
      <>
        <path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7Z" />
        <path d="M14 3v4h4" />
        <path d="M9 12h6M9 16h6" />
      </>
    ),
    tunggu: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 7.5v4.7l3 1.8" />
      </>
    ),
    piala: (
      <>
        <path d="M7.5 4h9v3.5a4.5 4.5 0 0 1-9 0Z" />
        <path d="M7.5 5H4.5v1a3 3 0 0 0 3 3M16.5 5h3v1a3 3 0 0 1-3 3" />
        <path d="M12 12v4" />
        <path d="M9 20h6" />
        <path d="M10 16h4l.6 4H9.4Z" />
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
    <div className="relative isolate bg-pine text-mist">
      {/*
        Background layer. `-z-10` inside the `isolate` stacking context keeps it
        painted behind the content wrapper but still above the page background.
        Without the negative z-index the wrapper (a later, positioned sibling)
        covers the grid completely — verified with elementFromPoint: 90/90 probe
        points hit the wrapper and none hit the grid.
      */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-grid-tiles opacity-60"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
        <div className="max-w-3xl space-y-5">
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
                    Enam langkah dari pendaftaran sampai babak final.
                  </p>
                </div>
                <Link
                  href="/login"
                  className="shrink-0 text-sm font-semibold text-mint hover:text-pale-sage"
                >
                  Mulai →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

          <WindowFrame title="peserta">
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3 sm:p-6">
              <StatTile
                label="Peserta terdaftar"
                value={stat.jumlah_peserta}
                hint="Siswa/i SMA dari berbagai sekolah"
              />
              <StatTile
                label="Sekolah peserta"
                value={stat.jumlah_sekolah}
                hint="Asal sekolah yang terwakili"
              />
              <StatTile
                label="Peserta final"
                value={stat.jumlah_finalis}
                hint="Lolos ke babak Final Offline"
              />
            </div>
          </WindowFrame>
        </div>
      </div>
    </div>
  );
}
