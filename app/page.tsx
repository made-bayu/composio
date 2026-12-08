import Link from "next/link";
import type { ReactNode } from "react";
import { getBerandaData } from "@/lib/queries/public";
import { rupiah, isProjectCategory } from "@/lib/format";
import { HeroCarousel } from "@/components/hero-carousel";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";

// Presentation-only figure. There is no prize-pool column in the schema, so
// this is not derived from the database and does not affect the data model.
const TOTAL_HADIAH = 100_000_000;

const JENIS_KOMPETISI: Record<string, { tag: "Soal" | "Proyek"; teks: string }> = {
  competitive_programming: {
    tag: "Soal",
    teks: "Soal algoritma dengan batas waktu; peringkat dihitung dari jumlah soal AC dan waktu submisi.",
  },
  ctf: {
    tag: "Soal",
    teks: "Tantangan keamanan siber—kriptografi, web, reverse engineering, forensik—dengan poin per flag.",
  },
  hackathon: {
    tag: "Proyek",
    teks: "Membangun prototipe perangkat lunak dalam waktu terbatas, lalu dinilai juri dari ide dan demo.",
  },
  data_science: {
    tag: "Proyek",
    teks: "Mengolah dataset dan membangun model prediktif, dinilai juri dari metrik dan penalaran.",
  },
};

const ILUSTRASI_CABANG: Record<string, string> = {
  competitive_programming: "/cabang/competitive-programming.webp",
  ctf: "/cabang/capture-the-flag.webp",
  hackathon: "/cabang/hackathon.webp",
  data_science: "/cabang/data-science.webp",
};

function Tag({ children, tone }: { children: ReactNode; tone: "soal" | "proyek" }) {
  const cls =
    tone === "soal"
      ? "border-mint/30 bg-mint/10 text-mint"
      : "border-pale-sage/25 bg-pale-sage/10 text-pale-sage";
  return (
    <span
      className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${cls}`}
    >
      {children}
    </span>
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
            Competitive Programming, Capture The Flag, Hackathon, dan Data Science
            dalam satu sistem—dari pendaftaran tim dan verifikasi pembayaran
            hingga submisi, penilaian juri, dan peringkat.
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
          {cabang.length > 0 ? (
            <WindowFrame title="jenis-kompetisi">
              <div className="p-5 sm:p-6">
                <div className="mb-5">
                  <h2 className="font-display text-xl font-bold text-white">Jenis Kompetisi</h2>
                  <p className="mt-1 text-sm text-pale-sage/60">
                    Dua format berbasis soal dan dua berbasis proyek, dengan mekanisme
                    penilaian yang berbeda.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {cabang.map((c) => {
                    const info = JENIS_KOMPETISI[c.kategori];
                    return (
                      <div
                        key={c.cabang_id}
                        className="rounded-md border border-hunter/40 bg-white/[0.02] p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-sm font-bold leading-tight text-mist">
                            {c.nama_cabang}
                          </h3>
                          <Tag tone={info?.tag === "Proyek" ? "proyek" : "soal"}>
                            {info?.tag ?? "Lomba"}
                          </Tag>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-pale-sage/60">
                          {info?.teks ?? "Cabang lomba pada edisi ini."}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </WindowFrame>
          ) : null}

          <WindowFrame title="cabang-lomba">
            <div className="p-5 sm:p-6">
              <div className="mb-5 flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Cabang Lomba</h2>
                  <p className="mt-1 text-sm text-pale-sage/60">
                    Biaya, syarat anggota, dan sisa kuota setiap cabang.
                  </p>
                </div>
                <Link
                  href="/katalog"
                  className="shrink-0 text-sm font-semibold text-mint hover:text-pale-sage"
                >
                  Detail →
                </Link>
              </div>

              {cabang.length === 0 ? (
                <div className="rounded-md border border-dashed border-hunter/50 p-8 text-center text-sm text-pale-sage/50">
                  Belum ada cabang lomba yang dibuka.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {cabang.map((c) => (
                    <div
                      key={c.cabang_id}
                      className="rounded-md border border-hunter/40 bg-white/[0.02] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-bold leading-tight text-mist">
                          {c.nama_cabang}
                        </h3>
                        <Tag tone={isProjectCategory(c.kategori) ? "proyek" : "soal"}>
                          {isProjectCategory(c.kategori) ? "Proyek" : "Soal"}
                        </Tag>
                      </div>
                      <dl className="mt-3 space-y-1 text-xs text-pale-sage/50">
                        <div className="flex justify-between">
                          <dt>Biaya</dt>
                          <dd className="font-mono-data text-pale-sage/90">
                            {rupiah(c.biaya_daftar)}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt>Anggota</dt>
                          <dd className="font-mono-data text-pale-sage/90">
                            {c.min_anggota}–{c.maks_anggota}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt>Sisa kuota</dt>
                          <dd className="font-mono-data text-pale-sage/90">
                            {c.sisa_kuota} / {c.kuota_tim}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ))}
                </div>
              )}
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
                <p className="mt-1 text-sm text-pale-sage/60">Pendukung edisi aktif.</p>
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
