import { getPembayaranMasuk, getSemuaTim } from "@/lib/queries/panitia";
import { rupiah, waktu } from "@/lib/format";
import { verifikasiAction } from "../actions";
import { VerifikasiButtons } from "../forms";
import { Badge, Card, Empty, SectionTitle } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tim & Verifikasi" };

export default async function PanitiaTimPage() {
  const [pembayaran, tim] = await Promise.all([
    getPembayaranMasuk(),
    getSemuaTim(),
  ]);

  return (
    <div className="space-y-6">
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
                    <h3 className="font-display font-bold text-pine">{p.nama_tim}</h3>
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
                  <p className="text-xs text-hunter mt-0.5">
                    {p.nama_cabang} · {p.metode ?? "-"} · {waktu(p.tgl_bayar)}
                  </p>
                  <p className="text-sm font-mono-data text-pine mt-1">
                    {rupiah(p.jumlah)}
                  </p>
                  {p.bukti_url ? (
                    <a
                      href={p.bukti_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-emerald-action underline break-all"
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

      <Card className="p-5">
        <SectionTitle title="Semua Tim" />
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-hunter border-b border-pale-sage">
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
              <tr key={t.tim_id} className="border-b border-pale-sage/60">
                <td className="py-2 font-semibold text-pine">{t.nama_tim}</td>
                <td className="py-2 text-hunter">{t.nama_cabang}</td>
                <td className="py-2 text-hunter">{t.ketua}</td>
                <td className="py-2 text-right font-mono-data">{t.jumlah_anggota}</td>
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
                <td className="py-2 text-hunter">{t.lolos_terakhir ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
