import { getPembayaranMasuk, getSemuaTim } from "@/lib/queries/panitia";
import { rupiah, waktu } from "@/lib/format";
import { verifikasiAction } from "../actions";
import { VerifikasiButtons } from "../forms";
import { Badge, Card, Empty, SectionTitle } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tim & Verifikasi" };

export default async function PanitiaTimPage() {
  const [pembayaran, tim] = await Promise.all([
    getPembayaranMasuk(),
    getSemuaTim(),
  ]);

  return (
    <div className="space-y-6">
      <WindowFrame title="verifikasi-pembayaran" bodyClassName="p-5 sm:p-6">
        <SectionTitle
          title="Verifikasi Pembayaran"
          subtitle="Verifikasi otomatis memasukkan tim ke babak pertama."
        />

        {pembayaran.length === 0 ? (
          <Empty>Belum ada pembayaran.</Empty>
        ) : (
          <div className="space-y-3">
            {pembayaran.map((p) => (
              <Card key={p.pembayaran_id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-white">{p.nama_tim}</h3>
                      <Badge
                        tone={
                          p.status === "terverifikasi"
                            ? "success"
                            : p.status === "ditolak"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {p.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-pale-sage/60 mt-0.5">
                      {p.nama_cabang} · {p.metode ?? "-"} · {waktu(p.tgl_bayar)}
                    </p>
                    <p className="text-sm font-mono-data text-mist mt-1">
                      {rupiah(p.jumlah)}
                    </p>
                    {p.bukti_url ? (
                      <a
                        href={p.bukti_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-mint underline break-all hover:text-pale-sage"
                      >
                        Lihat bukti
                      </a>
                    ) : null}
                  </div>
                  <VerifikasiButtons
                    action={verifikasiAction}
                    pembayaranId={p.pembayaran_id}
                    status={p.status}
                  />
                </div>
              </Card>
            ))}
          </div>
        )}
      </WindowFrame>

      <WindowFrame title="semua-tim" bodyClassName="p-5">
        <SectionTitle title="Semua Tim" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-pale-sage/50 border-b border-hunter/50">
                <th className="py-2">Tim</th>
                <th className="py-2">Cabang</th>
                <th className="py-2">Ketua</th>
                <th className="py-2 text-right">Anggota</th>
                <th className="py-2">Bayar</th>
                <th className="py-2">Babak</th>
              </tr>
            </thead>
            <tbody>
              {tim.map((t) => (
                <tr key={t.tim_id} className="border-b border-hunter/30">
                  <td className="py-2 font-semibold text-mist">{t.nama_tim}</td>
                  <td className="py-2 text-pale-sage/60">{t.nama_cabang}</td>
                  <td className="py-2 text-pale-sage/60">{t.ketua}</td>
                  <td className="py-2 text-right font-mono-data text-mist">{t.jumlah_anggota}</td>
                  <td className="py-2">
                    <Badge
                      tone={
                        t.status_bayar === "terverifikasi"
                          ? "success"
                          : t.status_bayar === "ditolak"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {t.status_bayar ?? "-"}
                    </Badge>
                  </td>
                  <td className="py-2 text-pale-sage/60">{t.lolos_terakhir ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </WindowFrame>
    </div>
  );
}
