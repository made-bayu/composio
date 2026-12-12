import { Badge, Card, Empty, SectionTitle } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { rupiah, waktu } from "@/lib/format";
import { listPembayaran } from "@/lib/queries/panitia";
import { verifikasiAction } from "../actions";
import { VerifikasiButtons } from "../forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pembayaran" };

export default async function PanitiaPembayaranPage() {
  const rows = await listPembayaran();
  const pending = rows.filter((r) => r.status_verifikasi === "Pending").length;

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Verifikasi Pembayaran"
        subtitle="Aksi memanggil stored procedure sp_verifikasi_pembayaran; trigger memperbarui status pendaftaran otomatis."
      />

      <WindowFrame title="antrean" bodyClassName="p-5 sm:p-6">
        <SectionTitle
          title={`${rows.length} pembayaran`}
          subtitle={`${pending} masih Pending.`}
        />

        {rows.length === 0 ? (
          <Empty>Belum ada pembayaran.</Empty>
        ) : (
          <div className="space-y-3">
            {rows.map((p) => (
              <Card key={p.id_pembayaran} className="p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-bold text-white">{p.nama_peserta}</h3>
                      <Badge
                        tone={
                          p.status_verifikasi === "Lunas"
                            ? "success"
                            : p.status_verifikasi === "Ditolak"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {p.status_verifikasi}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-pale-sage/60">
                      {p.nama_tahap} · {p.metode_pembayaran} · {waktu(p.tanggal_bayar)}
                    </p>
                    <p className="mt-1 font-mono-data text-sm text-mist">
                      {rupiah(p.jumlah_bayar)}
                    </p>
                    <p className="mt-0.5 text-xs text-pale-sage/50">
                      Verifikator: {p.verifikator ?? "belum ada"}
                    </p>
                  </div>
                  <VerifikasiButtons
                    action={verifikasiAction}
                    idPembayaran={p.id_pembayaran}
                    status={p.status_verifikasi}
                  />
                </div>
              </Card>
            ))}
          </div>
        )}
      </WindowFrame>
    </div>
  );
}
