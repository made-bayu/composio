import Link from "next/link";
import { Badge, Card, Empty, PageShell } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { getSession } from "@/lib/auth";
import { rupiah, tanggal } from "@/lib/format";
import { getTahapPublik } from "@/lib/queries/public";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tahap" };

export default async function TahapPage() {
  const [tahap, session] = await Promise.all([getTahapPublik(), getSession()]);
  const daftarHref =
    session?.role === "peserta" ? "/peserta/daftar" : "/login?next=/peserta/daftar";

  return (
    <PageShell>
      <WindowFrame title="tahap-lomba">
        <div className="p-5 sm:p-6">
          <div className="mb-5">
            <h1 className="font-display text-2xl font-bold text-white">Tahap Lomba</h1>
            <p className="mt-1 text-sm text-pale-sage/60">
              Dua babak, dua biaya pendaftaran. Kuota lolos menentukan siapa yang maju ke Final
              Offline.
            </p>
          </div>

          {tahap.length === 0 ? (
            <Empty>Belum ada tahap lomba yang dibuka.</Empty>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {tahap.map((t) => {
                const persen = Math.min(
                  100,
                  Math.round((t.kuota_lolos / Math.max(1, t.jumlah_pendaftar)) * 100),
                );
                const ditutup = new Date().toISOString().slice(0, 10) > t.tanggal_mulai;
                return (
                  <Card key={t.id_tahap} className="flex flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-white">{t.nama_tahap}</h2>
                        <p className="mt-1 text-xs text-pale-sage/50">
                          {tanggal(t.tanggal_mulai)} – {tanggal(t.tanggal_selesai)}
                        </p>
                      </div>
                      <Badge tone={t.mode_pelaksanaan === "Online" ? "success" : "info"}>
                        {t.mode_pelaksanaan}
                      </Badge>
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <dt className="text-xs text-pale-sage/50">Biaya pendaftaran</dt>
                        <dd className="font-mono-data text-mist">{rupiah(t.biaya_pendaftaran)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-pale-sage/50">Kuota lolos</dt>
                        <dd className="font-mono-data text-mist">{t.kuota_lolos} peserta</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-pale-sage/50">Pendaftar</dt>
                        <dd className="font-mono-data text-mist">{t.jumlah_pendaftar}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-pale-sage/50">Terdaftar</dt>
                        <dd className="font-mono-data text-mist">{t.jumlah_terdaftar}</dd>
                      </div>
                    </dl>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-pale-sage/60">
                        <span>Peluang lolos</span>
                        <span className="font-mono-data">
                          {t.kuota_lolos} / {t.jumlah_pendaftar}
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-mint/10">
                        <div className="h-full rounded-full bg-mint" style={{ width: `${persen}%` }} />
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3">
                      <span className="text-xs text-pale-sage/50">
                        {ditutup ? "Pendaftaran ditutup" : `Dibuka sampai ${tanggal(t.tanggal_mulai)}`}
                      </span>
                      <Link
                        href={daftarHref}
                        className="inline-flex h-8 items-center rounded-[6px] border border-mint/30 bg-mint/10 px-3 text-[11px] font-semibold text-mint hover:bg-mint/20"
                      >
                        Daftar tahap →
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </WindowFrame>
    </PageShell>
  );
}
