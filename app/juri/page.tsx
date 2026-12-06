import { requireRole } from "@/lib/auth";
import { getAntreanJuri, getJuriProfil } from "@/lib/queries/juri";
import { simpanSkorAction } from "./actions";
import { SkorForm } from "./forms";
import { Badge, Card, Empty, SectionTitle, Stat } from "@/components/ui";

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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white border border-pale-sage rounded-ui p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-hunter uppercase tracking-wide">Juri</p>
          <h1 className="font-display text-2xl font-bold text-pine mt-1">
            {profil?.nama_juri ?? session.displayName}
          </h1>
          <p className="text-sm text-hunter mt-1">
            {profil ? `${profil.asal} · ${profil.keahlian ?? "-"}` : "-"}
          </p>
        </div>
        <div className="flex gap-3">
          <Stat label="Antrean" value={antrean.length} />
          <Stat label="Sudah dinilai" value={dinilai} />
        </div>
      </div>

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
                  <h2 className="font-display font-bold text-pine">{a.nama_tim}</h2>
                  <p className="text-xs text-hunter">
                    {a.nama_cabang} · {a.nama_tahap}
                  </p>
                  <p className="text-xs text-hunter mt-1">{a.anggota}</p>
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
                  className="inline-block text-xs font-mono-data text-emerald-action underline break-all"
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
    </div>
  );
}
