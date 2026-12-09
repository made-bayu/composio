import { requireRole } from "@/lib/auth";
import { getAntreanJuri, getJuriProfil } from "@/lib/queries/juri";
import { simpanSkorAction } from "./actions";
import { SkorForm } from "./forms";
import { Badge, Card, Empty, PageShell, SectionTitle, Stat } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";
export const metadata = { title: "Portal Juri" };

export default async function JuriPage() {
  const session = await requireRole("juri");
  const juriId = session.juriId as number;

  const [profil, antrean] = await Promise.all([
    getJuriProfil(juriId),
    getAntreanJuri(juriId),
  ]);

  const dinilai = antrean.filter((a) => a.skor_saya !== null).length;

  return (
    <PageShell size="lg">
      <div className="space-y-6">
        <WindowFrame title="juri/profil" bodyClassName="p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-pale-sage/50 uppercase tracking-wide">Juri</p>
              <h1 className="font-display text-2xl font-bold text-white mt-1">
                {profil?.nama_juri ?? session.displayName}
              </h1>
              <p className="text-sm text-pale-sage/60 mt-1">
                {profil ? `${profil.asal} · ${profil.keahlian ?? "-"}` : "-"}
              </p>
            </div>
            <div className="flex gap-3">
              <Stat label="Antrean" value={antrean.length} />
              <Stat label="Sudah dinilai" value={dinilai} />
            </div>
          </div>
        </WindowFrame>

        <WindowFrame title="antrean-penilaian" bodyClassName="p-5 sm:p-6">
          <SectionTitle
            title="Antrean Penilaian"
            subtitle="Hanya tim pada cabang berbasis proyek yang sudah mengirim repositori."
          />

          {antrean.length === 0 ? (
            <Empty>Belum ada tim yang perlu dinilai.</Empty>
          ) : (
            <div className="space-y-4">
              {antrean.map((a) => (
                <Card key={a.partisipasi_id} className="p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display font-bold text-white">{a.nama_tim}</h2>
                      <p className="text-xs text-pale-sage/60">
                        {a.nama_cabang} · {a.nama_tahap}
                      </p>
                      <p className="text-xs text-pale-sage/60 mt-1">{a.anggota}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={a.skor_saya !== null ? "success" : "warning"}>
                        {a.skor_saya !== null ? `skor ${a.skor_saya}` : "belum dinilai"}
                      </Badge>
                      {a.rata_skor ? (
                        <Badge tone="info">rata {a.rata_skor}</Badge>
                      ) : null}
                    </div>
                  </div>

                  {a.repo_url ? (
                    <a
                      href={a.repo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs font-mono-data text-mint underline break-all hover:text-pale-sage"
                    >
                      {a.repo_url}
                    </a>
                  ) : null}

                  <SkorForm
                    action={simpanSkorAction}
                    partisipasiId={a.partisipasi_id}
                    skor={a.skor_saya}
                    catatan={a.catatan_saya}
                  />
                </Card>
              ))}
            </div>
          )}
        </WindowFrame>
      </div>
    </PageShell>
  );
}
