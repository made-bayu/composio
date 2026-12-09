import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { getPartisipasiTim } from "@/lib/queries/peserta";
import { isProjectCategory, waktu } from "@/lib/format";
import { kirimSubmisiAction } from "../../../actions";
import { SubmisiForm } from "../../../forms";
import { Badge, Empty, PageShell, SectionTitle } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";

export default async function SubmisiPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireRole("mahasiswa");
  const timId = Number((await params).id);

  const tim = await queryOne<{ tim_id: number; nama_tim: string; nama_cabang: string; kategori: string }>(
    `select t.tim_id, t.nama_tim, c.nama_cabang, c.kategori
       from tim t join cabang_lomba c on c.cabang_id = t.cabang_id
      where t.tim_id = $1
        and exists (select 1 from anggota_tim a where a.tim_id = t.tim_id and a.nrp = $2)`,
    [timId, session.mahasiswaNrp],
  );

  if (!tim) notFound();

  const partisipasi = await getPartisipasiTim(timId);
  const bahasa = await query<{ bahasa_id: number; nama_bahasa: string; versi: string }>(
    `select b.bahasa_id, b.nama_bahasa, b.versi
       from cabang_bahasa cb join bahasa_pemrograman b on b.bahasa_id = cb.bahasa_id
      where cb.cabang_id = (select cabang_id from tim where tim_id = $1)
      order by b.nama_bahasa`,
    [timId],
  );

  const semuaSubmisi = await query<{
    partisipasi_id: number;
    submisi_id: number;
    kode_soal: string | null;
    verdict: string;
    waktu_submit: string;
    repo_url: string | null;
    nama_bahasa: string;
  }>(
    `select s.partisipasi_id, s.submisi_id, s.kode_soal, s.verdict,
            s.waktu_submit::text, s.repo_url, b.nama_bahasa
       from submisi s
       join bahasa_pemrograman b on b.bahasa_id = s.bahasa_id
      where s.partisipasi_id = any($1::int[])
      order by s.waktu_submit desc`,
    [partisipasi.map((p) => p.partisipasi_id)],
  );

  const daftar = partisipasi.map((p) => ({
    ...p,
    riwayat: semuaSubmisi.filter((s) => s.partisipasi_id === p.partisipasi_id),
  }));

  const proyek = isProjectCategory(tim.kategori);

  return (
    <PageShell size="md">
      <div className="space-y-6">
        <WindowFrame title="submisi" bodyClassName="p-6">
          <Link href="/peserta" className="text-xs font-semibold text-mint hover:text-pale-sage">
            ← Dasbor peserta
          </Link>
          <h1 className="font-display text-2xl font-bold text-white mt-2">
            Submisi · {tim.nama_tim}
          </h1>
          <p className="text-sm text-pale-sage/60 mt-1">
            {tim.nama_cabang} · {proyek ? "berbasis proyek" : "berbasis soal"}
          </p>
        </WindowFrame>

        {daftar.length === 0 ? (
          <Empty>Tim belum masuk babak mana pun.</Empty>
        ) : (
          daftar.map((p) => (
            <WindowFrame
              key={p.partisipasi_id}
              title={`babak-${p.urutan}`}
              bodyClassName="p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <SectionTitle title={`${p.urutan}. ${p.nama_tahap}`} />
                <Badge tone={p.status === "lolos" ? "success" : p.status === "gugur" ? "danger" : "warning"}>
                  {p.status}
                </Badge>
              </div>

              <SubmisiForm
                action={kirimSubmisiAction}
                partisipasiId={p.partisipasi_id}
                bahasa={bahasa}
                isProyek={proyek}
              />

              <div>
                <p className="text-xs font-semibold text-pale-sage/50 uppercase tracking-wide mb-2">
                  Riwayat submisi
                </p>
                {p.riwayat.length === 0 ? (
                  <p className="text-sm text-pale-sage/60">Belum ada submisi.</p>
                ) : (
                  <ul className="divide-y divide-hunter/40">
                    {p.riwayat.map((s) => (
                      <li key={s.submisi_id} className="py-2 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-mono-data text-mist">
                            {s.kode_soal ?? s.repo_url ?? "-"}
                          </p>
                          <p className="text-xs text-pale-sage/60">
                            {s.nama_bahasa} · {waktu(s.waktu_submit)}
                          </p>
                        </div>
                        <Badge
                          tone={
                            s.verdict === "AC"
                              ? "success"
                              : s.verdict === "pending"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {s.verdict}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </WindowFrame>
          ))
        )}
      </div>
    </PageShell>
  );
}
