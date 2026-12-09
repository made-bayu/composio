import { getCabang, getSemuaBahasa, getSemuaTahap } from "@/lib/queries/public";
import { rupiah, isProjectCategory } from "@/lib/format";
import { Badge, Card, Empty, PageShell, SectionTitle } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";
export const metadata = { title: "Katalog Cabang" };

export default async function KatalogPage() {
  const [cabang, bahasa, tahap] = await Promise.all([
    getCabang(),
    getSemuaBahasa(),
    getSemuaTahap(),
  ]);

  const detail = cabang.map((c) => ({
    ...c,
    bahasa: bahasa.get(c.cabang_id) ?? [],
    tahap: tahap.get(c.cabang_id) ?? [],
  }));

  return (
    <PageShell size="xl">
      <WindowFrame title="katalog-cabang" bodyClassName="p-5 sm:p-6 space-y-5">
        <SectionTitle
          title="Katalog Cabang Lomba"
          subtitle="Cari tahu syarat, kuota, bahasa, dan babak di setiap cabang lomba."
        />

        {detail.length === 0 ? (
          <Empty>Belum ada cabang lomba.</Empty>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {detail.map((c) => (
              <Card key={c.cabang_id} className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">
                      {c.nama_cabang}
                    </h2>
                    <p className="text-xs text-pale-sage/50 mt-1 font-mono-data">
                      {c.kategori}
                    </p>
                  </div>
                  <Badge tone={isProjectCategory(c.kategori) ? "info" : "success"}>
                    {isProjectCategory(c.kategori) ? "Berbasis proyek" : "Berbasis soal"}
                  </Badge>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-pale-sage/50">Biaya</dt>
                    <dd className="font-mono-data text-mist">{rupiah(c.biaya_daftar)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-pale-sage/50">Anggota</dt>
                    <dd className="font-mono-data text-mist">
                      {c.min_anggota}–{c.maks_anggota}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-pale-sage/50">Kuota</dt>
                    <dd className="font-mono-data text-mist">
                      {c.terdaftar} / {c.kuota_tim}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-pale-sage/50">Batas daftar</dt>
                    <dd className="font-mono-data text-mist">{c.batas_daftar}</dd>
                  </div>
                </dl>

                <div>
                  <p className="text-xs font-semibold text-pale-sage/50 mb-1">Bahasa</p>
                  <div className="flex flex-wrap gap-1.5">
                    {c.bahasa.map((b) => (
                      <span
                        key={b.bahasa_id}
                        className="px-2 py-0.5 text-[11px] font-mono-data bg-white/[0.06] text-soft-mint border border-hunter/50 rounded-[4px]"
                      >
                        {b.nama_bahasa} {b.versi}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-pale-sage/50 mb-1">Babak</p>
                  <ol className="text-sm text-mist space-y-1">
                    {c.tahap.map((t) => (
                      <li key={t.tahap_id} className="flex justify-between gap-3">
                        <span>
                          {t.urutan}. {t.nama_tahap}
                        </span>
                        <span className="font-mono-data text-xs text-pale-sage/50">
                          {t.tgl_pelaksanaan ?? "-"}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="pt-1">
                  <div className="h-2 rounded-full bg-mint/10 overflow-hidden">
                    <div
                      className="h-full bg-mint"
                      style={{
                        width: `${Math.min(100, Math.round((c.terdaftar / Math.max(1, c.kuota_tim)) * 100))}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-pale-sage/50 mt-1">
                    Sisa {c.sisa_kuota} dari {c.kuota_tim} slot.
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </WindowFrame>
    </PageShell>
  );
}
