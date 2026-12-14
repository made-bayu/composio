import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, Card, PageShell } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { requireRole } from "@/lib/auth";
import { rupiah, tanggal } from "@/lib/format";
import { getTahapPilihan } from "@/lib/queries/peserta";
import { daftarAction } from "../actions";
import { KembaliKeDasbor } from "./exit-guard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Daftar Tahap" };

export default async function DaftarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireRole("peserta");
  if (!session.pesertaId) redirect("/login");
  const { error } = await searchParams;

  const tahap = await getTahapPilihan(session.pesertaId);
  const tersedia = tahap.filter((t) => !t.sudah_terdaftar && t.dibuka && t.memenuhi_syarat);
  const sudahDaftar = tahap.some((t) => t.sudah_terdaftar);

  return (
    <PageShell size="lg">
      <div className="space-y-6">
        <WindowFrame title="peserta/daftar-tahap">
          <div className="p-5 sm:p-6">
            <h1 className="font-display text-2xl font-bold text-white">Daftar Tahap</h1>
            <p className="mt-1 text-sm text-pale-sage/60">
              Satu peserta hanya boleh terdaftar sekali pada tiap tahap. Final terbuka bila
              peringkatmu masuk kuota lolos penyisihan.
            </p>

            <div className="mt-5 space-y-3">
              {tahap.map((t) => {
                const alasan = t.sudah_terdaftar
                  ? "Sudah terdaftar"
                  : !t.memenuhi_syarat
                    ? `Belum lolos (peringkat ${t.peringkat_sebelumnya ?? "—"} di luar kuota)`
                    : !t.dibuka
                      ? "Pendaftaran ditutup"
                      : "Terbuka";
                return (
                  <Card key={t.id_tahap} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-sm font-semibold text-mist">{t.nama_tahap}</h2>
                          <Badge tone={t.mode_pelaksanaan === "Online" ? "success" : "info"}>
                            {t.mode_pelaksanaan}
                          </Badge>
                          <Badge
                            tone={
                              alasan === "Terbuka"
                                ? "success"
                                : alasan === "Sudah terdaftar"
                                  ? "info"
                                  : "warning"
                            }
                          >
                            {alasan}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-pale-sage/50">
                          {rupiah(t.biaya_pendaftaran)} · mulai {tanggal(t.tanggal_mulai)} · kuota
                          lolos {t.kuota_lolos}
                        </p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </WindowFrame>

        <WindowFrame title="peserta/form-pendaftaran" bodyClassName="p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-white">Pilih Tahap</h2>
          <p className="mt-1 text-sm text-pale-sage/60">
            Setelah mendaftar, kamu langsung diarahkan ke halaman pembayaran.
          </p>

          {error ? (
            <p className="mt-4 rounded-ui border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger-text">
              {error}
            </p>
          ) : null}

          {tersedia.length === 0 ? (
            <>
              <p className="mt-4 rounded-ui border border-dashed border-hunter/50 px-3 py-4 text-sm text-pale-sage/50">
                Tidak ada tahap yang bisa didaftar saat ini. Lihat status di atas; hubungi panitia
                bila perlu.
              </p>
              <div className="mt-4">
                <KembaliKeDasbor sudahDaftar={sudahDaftar} />
              </div>
            </>
          ) : (
            <form action={daftarAction} className="mt-4 space-y-4">
              <div>
                <label htmlFor="id_tahap" className="block text-sm font-semibold text-mist">
                  Tahap
                </label>
                <select id="id_tahap" name="id_tahap" required className="field mt-1">
                  <option value="">Pilih tahap</option>
                  {tersedia.map((t) => (
                    <option key={t.id_tahap} value={t.id_tahap}>
                      {t.nama_tahap} — {rupiah(t.biaya_pendaftaran)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="rounded-ui bg-emerald-action px-4 py-2 text-sm font-semibold text-white hover:bg-mint"
                >
                  Daftar & buat tagihan
                </button>
                <KembaliKeDasbor sudahDaftar={sudahDaftar} />
              </div>
            </form>
          )}
        </WindowFrame>
      </div>
    </PageShell>
  );
}
