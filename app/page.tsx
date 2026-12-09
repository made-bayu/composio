import Link from "next/link";
import type { ReactNode } from "react";
import { getBerandaData } from "@/lib/queries/public";
import { rupiah } from "@/lib/format";
import { HeroCarousel } from "@/components/hero-carousel";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";

// Presentation-only figure. There is no prize-pool column in the schema, so
// this is not derived from the database and does not affect the data model.
const TOTAL_HADIAH = 100_000_000;

const JENIS_KOMPETISI: Record<string, { tag: "Soal" | "Proyek"; teks: string }> = {
  competitive_programming: {
    tag: "Soal",
    teks: "Selesaikan soal algoritma dalam batas waktu. Peringkat ditentukan dari jumlah soal yang diterima dan waktu pengumpulan.",
  },
  ctf: {
    tag: "Soal",
    teks: "Pecahkan tantangan keamanan siber, mulai dari kriptografi dan web sampai reverse engineering dan forensik. Setiap flag bernilai poin.",
  },
  hackathon: {
    tag: "Proyek",
    teks: "Buat prototipe perangkat lunak dalam waktu terbatas. Juri akan menilai ide dan demonya.",
  },
  data_science: {
    tag: "Proyek",
    teks: "Olah dataset dan buat model prediktif. Juri akan menilai hasil dan alasan di balik pendekatanmu.",
  },
};

const ILUSTRASI_CABANG: Record<string, string> = {
  competitive_programming: "/cabang/competitive-programming-3.webp",
  ctf: "/cabang/capture-the-flag-3.webp",
  hackathon: "/cabang/hackathon-3.webp",
  data_science: "/cabang/data-science-3.webp",
};

type IkonLangkah = "akun" | "tim" | "daftar" | "verifikasi";

const LANGKAH: { judul: string; teks: string; ikon: IkonLangkah }[] = [
  {
    judul: "Masuk dengan NIM",
    teks: "Panitia akan membuat akunmu. Gunakan NIM untuk masuk ke dasbor.",
    ikon: "akun",
  },
  {
    judul: "Bentuk tim",
    teks: "Ajak temanmu dan isi data anggota sesuai ketentuan cabang yang dipilih.",
    ikon: "tim",
  },
  {
    judul: "Daftar & unggah bukti",
    teks: "Pilih cabang, lalu unggah bukti pembayaran biaya pendaftaran.",
    ikon: "daftar",
  },
  {
    judul: "Verifikasi & bertanding",
    teks: "Panitia akan memeriksa pembayaranmu. Jadwal babak dan submisi bisa kamu lihat di dasbor.",
    ikon: "verifikasi",
  },
];

const FAQ: { tanya: string; jawab: string }[] = [
  {
    tanya: "Apakah saya bisa membuat akun sendiri?",
    jawab:
      "Belum bisa. Akun dibuat oleh panitia. Jika sudah terdaftar, kamu bisa masuk dengan NIM.",
  },
  {
    tanya: "Berapa jumlah anggota satu tim?",
    jawab:
      "Tergantung cabang: 1–3 untuk Competitive Programming, 2–3 untuk Capture The Flag dan Data Science, serta 2–4 untuk Hackathon.",
  },
  {
    tanya: "Bagaimana pembayaran diverifikasi?",
    jawab:
      "Unggah bukti transfer di dasbor tim. Panitia akan memeriksanya dan memperbarui status pembayaranmu.",
  },
  {
    tanya: "Bolehkah satu akun mengikuti dua cabang?",
    jawab:
      "Boleh. Satu akun dapat tergabung di beberapa tim selama kuota cabang masih tersedia dan jadwal babaknya tidak bentrok.",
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
    tim: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />
        <path d="M16 5.5a2.6 2.6 0 0 1 0 5M18 14.6c1.6.6 2.6 2 3 4.4" />
      </>
    ),
    daftar: (
      <>
        <path d="M12 16V5" />
        <path d="m8 9 4-4 4 4" />
        <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
      </>
    ),
    verifikasi: (
      <>
        <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" />
        <path d="m9 11.5 2 2 4-4" />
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
      <div className="mt-1 font-mono-data text-2xl font-bold text-white">
        {value}
      </div>
      <div className="mt-1 text-xs text-pale-sage/40">{hint}</div>
    </div>
  );
}

export default async function HomePage() {
  const { edisi, cabang, sponsor } = await getBerandaData();

  const totalKuota = cabang.reduce((s, c) => s + c.kuota_tim, 0);
  const totalTerdaftar = cabang.reduce((s, c) => s + c.terdaftar, 0);

  return (
    <div className="relative bg-pine text-mist">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid-tiles opacity-60" />

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-2 rounded-ui border border-hunter/60 bg-white/[0.04] px-3 py-1 text-xs text-pale-sage/80">
            <span className="h-2 w-2 rounded-full bg-mint" />
            Kompetisi pemrograman · {cabang.length} cabang lomba
          </span>
          <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            {edisi?.tema ?? "Composio"}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-pale-sage/70 sm:text-base">
            Pilih tantanganmu di Competitive Programming, Capture The Flag,
            Hackathon, atau Data Science. Daftarkan tim dan ikuti perkembangan
            lomba lewat Composio.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/login"
              className="rounded-ui bg-emerald-action px-5 py-2.5 text-sm font-semibold text-white hover:bg-mint"
            >
              Masuk / Daftar Tim
            </Link>
            <Link
              href="/katalog"
              className="rounded-ui border border-hunter/60 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-mist hover:bg-white/[0.08]"
            >
              Lihat Cabang
            </Link>
          </div>
        </div>

        <div className="mt-10 sm:mt-12">
          <HeroCarousel
            items={cabang.map((c) => ({
              cabang_id: c.cabang_id,
              nama_cabang: c.nama_cabang,
              kategori: c.kategori,
              tag: JENIS_KOMPETISI[c.kategori]?.tag ?? "Soal",
              teks: JENIS_KOMPETISI[c.kategori]?.teks ?? "Cabang lomba pada edisi ini.",
              biaya_daftar: c.biaya_daftar,
              min_anggota: c.min_anggota,
              maks_anggota: c.maks_anggota,
              kuota_tim: c.kuota_tim,
              terdaftar: c.terdaftar,
              batas_daftar: c.batas_daftar,
              gambar: ILUSTRASI_CABANG[c.kategori] ?? "",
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
                    Empat langkah dari masuk sampai babak pertama dimulai.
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
                    <p className="mt-1.5 text-xs leading-relaxed text-pale-sage/60">
                      {l.teks}
                    </p>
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
                  Pertanyaan yang paling sering muncul soal akun, tim, dan pembayaran.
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
              <StatTile label="Total tim" value={totalTerdaftar} hint="Semua cabang" />
              <StatTile
                label="Sisa kuota"
                value={Math.max(0, totalKuota - totalTerdaftar)}
                hint="Semua cabang"
              />
              <StatTile
                label="Prize pool"
                value={rupiah(TOTAL_HADIAH)}
                hint="Total hadiah edisi ini"
              />
            </div>
          </WindowFrame>

          <WindowFrame title="sponsor">
            <div className="p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="font-display text-xl font-bold text-white">Sponsor</h2>
                <p className="mt-1 text-sm text-pale-sage/60">Para sponsor yang mendukung Composio.</p>
              </div>

              {sponsor.length === 0 ? (
                <div className="rounded-md border border-dashed border-hunter/50 p-8 text-center text-sm text-pale-sage/50">
                  Belum ada sponsor.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {sponsor.map((s) => (
                    <span
                      key={s.sponsor_id}
                      className="rounded-md border border-hunter/50 bg-white/[0.03] px-3 py-2 text-sm"
                    >
                      <span className="font-semibold text-mist">{s.nama_perusahaan}</span>
                      <span className="ml-2 text-[11px] uppercase text-soft-mint/60">
                        {s.paket}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </WindowFrame>
        </div>
      </div>
    </div>
  );
}
