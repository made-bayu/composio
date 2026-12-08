import Link from "next/link";
import { getBerandaData } from "@/lib/queries/public";
import { rupiah, isProjectCategory } from "@/lib/format";
import { Badge, Card, Empty, SectionTitle, Stat } from "@/components/ui";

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

export default async function HomePage() {
  const { edisi, cabang, sponsor } = await getBerandaData();

  const totalKuota = cabang.reduce((s, c) => s + c.kuota_tim, 0);
  const totalTerdaftar = cabang.reduce((s, c) => s + c.terdaftar, 0);

  return (
    <div>
      <section className="relative overflow-hidden bg-pine text-mist border-b border-forest">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid-tiles" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-ui bg-forest border border-hunter text-xs text-pale-sage">
              <span className="w-2 h-2 rounded-full bg-mint" />
              Kompetisi pemrograman · {cabang.length} cabang lomba
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight tracking-tight">
              {edisi?.tema ?? "Composio"}
            </h1>
            <p className="text-pale-sage text-sm sm:text-base max-w-xl leading-relaxed">
              Competitive Programming, Capture The Flag, Hackathon, dan Data Science
              dalam satu sistem—dari pendaftaran tim dan verifikasi pembayaran
              hingga submisi, penilaian juri, dan peringkat.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/login"
                className="px-5 py-2.5 rounded-ui bg-emerald-action hover:bg-mint text-white font-semibold text-sm"
              >
                Masuk / Daftar Tim
              </Link>
              <Link
                href="/katalog"
                className="px-5 py-2.5 rounded-ui bg-forest hover:bg-hunter text-mist border border-hunter font-semibold text-sm"
              >
                Lihat Cabang
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="bg-forest/80 border border-hunter rounded-ui p-4">
              <div className="text-xs text-soft-mint">Cabang lomba</div>
              <div className="font-display text-3xl font-bold text-white font-mono-data">
                {cabang.length}
              </div>
            </div>
            <div className="bg-forest/80 border border-hunter rounded-ui p-4">
              <div className="text-xs text-soft-mint">Tim terdaftar</div>
              <div className="font-display text-3xl font-bold text-white font-mono-data">
                {totalTerdaftar}
              </div>
            </div>
            <div className="bg-forest/80 border border-hunter rounded-ui p-4 col-span-2">
              <div className="flex items-center justify-between text-xs text-soft-mint">
                <span>Keterisian kuota</span>
                <span className="font-mono-data">
                  {totalTerdaftar} / {totalKuota}
                </span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-pine overflow-hidden">
                <div
                  className="h-full bg-mint"
                  style={{
                    width: `${Math.min(100, Math.round((totalTerdaftar / Math.max(1, totalKuota)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {cabang.length > 0 ? (
          <section>
            <SectionTitle
              title="Jenis Kompetisi"
              subtitle="Dua format berbasis soal dan dua berbasis proyek, dengan mekanisme penilaian yang berbeda."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {cabang.map((c) => {
                const info = JENIS_KOMPETISI[c.kategori];
                return (
                  <div
                    key={c.cabang_id}
                    className="bg-mist border border-pale-sage rounded-ui p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-pine text-sm leading-tight">
                        {c.nama_cabang}
                      </h3>
                      <Badge tone={info?.tag === "Proyek" ? "info" : "success"}>
                        {info?.tag ?? "Lomba"}
                      </Badge>
                    </div>
                    <p className="text-xs text-hunter leading-relaxed">
                      {info?.teks ?? "Cabang lomba pada edisi ini."}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        <section>
          <SectionTitle
            title="Cabang Lomba"
            subtitle="Biaya, syarat anggota, dan sisa kuota setiap cabang."
            action={
              <Link href="/katalog" className="text-sm font-semibold text-emerald-action">
                Detail →
              </Link>
            }
          />
          {cabang.length === 0 ? (
            <Empty>Belum ada cabang lomba yang dibuka.</Empty>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {cabang.map((c) => (
                <Card key={c.cabang_id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-bold text-pine leading-tight">
                      {c.nama_cabang}
                    </h3>
                    <Badge tone={isProjectCategory(c.kategori) ? "info" : "success"}>
                      {isProjectCategory(c.kategori) ? "Proyek" : "Soal"}
                    </Badge>
                  </div>
                  <dl className="text-xs text-hunter space-y-1">
                    <div className="flex justify-between">
                      <dt>Biaya</dt>
                      <dd className="font-mono-data text-pine">
                        {rupiah(c.biaya_daftar)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Anggota</dt>
                      <dd className="font-mono-data text-pine">
                        {c.min_anggota}–{c.maks_anggota}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Sisa kuota</dt>
                      <dd className="font-mono-data text-pine">
                        {c.sisa_kuota} / {c.kuota_tim}
                      </dd>
                    </div>
                  </dl>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Stat label="Total tim" value={totalTerdaftar} hint="Semua cabang" />
          <Stat
            label="Sisa kuota"
            value={Math.max(0, totalKuota - totalTerdaftar)}
            hint="Semua cabang"
          />
          <Stat label="Prize pool" value={rupiah(TOTAL_HADIAH)} hint="Total hadiah edisi ini" />
        </section>

        <section>
          <SectionTitle title="Sponsor" subtitle="Pendukung edisi aktif." />
          {sponsor.length === 0 ? (
            <Empty>Belum ada sponsor.</Empty>
          ) : (
            <div className="flex flex-wrap gap-2">
              {sponsor.map((s) => (
                <span
                  key={s.sponsor_id}
                  className="px-3 py-2 bg-white border border-pale-sage rounded-ui text-sm"
                >
                  <span className="font-semibold text-pine">{s.nama_perusahaan}</span>
                  <span className="text-hunter text-xs ml-2 uppercase">{s.paket}</span>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
