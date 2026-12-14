import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, Card, Empty, PageShell, Stat } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { requireRole } from "@/lib/auth";
import { rupiah, tanggal } from "@/lib/format";
import {
  getPendaftaranPeserta,
  getProfilPeserta,
  getRingkasanPeserta,
} from "@/lib/queries/peserta";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dasbor Peserta" };

const TONE_STATUS: Record<string, "success" | "warning" | "danger"> = {
  Terdaftar: "success",
  "Menunggu Pembayaran": "warning",
  Ditolak: "danger",
};

export default async function PesertaPage() {
  const session = await requireRole("peserta");
  if (!session.pesertaId) redirect("/login");

  const [profil, daftar, ringkasan] = await Promise.all([
    getProfilPeserta(session.pesertaId),
    getPendaftaranPeserta(session.pesertaId),
    getRingkasanPeserta(session.pesertaId),
  ]);

  return (
    <PageShell>
      <div className="space-y-6">
        <WindowFrame title="peserta/ringkasan">
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-soft-mint/70">Dasbor peserta</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-white">
                  {profil?.nama_peserta ?? session.displayName}
                </h1>
                <p className="mt-1 text-sm text-pale-sage/60">
                  {profil?.asal_sekolah} · {profil?.email}
                </p>
                <p className="mt-1 text-xs text-mint/70">
                  Username TLX:{" "}
                  <span className="font-mono-data">{profil?.username_tlx ?? "—"}</span>
                </p>
              </div>
              <Link
                href="/peserta/daftar"
                className="rounded-ui bg-emerald-action px-4 py-2 text-sm font-semibold text-white hover:bg-mint"
              >
                Daftar tahap
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Pendaftaran" value={ringkasan.jumlah_pendaftaran} hint="Lintas tahap" />
              <Stat label="Lunas" value={ringkasan.jumlah_lunas} hint="Terverifikasi" />
              <Stat label="Total dibayar" value={rupiah(ringkasan.total_dibayar)} hint="Hanya Lunas" />
              <Stat
                label="Skor terbaik"
                value={ringkasan.skor_terbaik ?? "—"}
                hint="Dari hasil yang sudah diinput"
              />
            </div>
          </div>
        </WindowFrame>

        <WindowFrame title="pendaftaran-saya">
          <div className="p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-white">Pendaftaran Saya</h2>
            <p className="mt-1 text-sm text-pale-sage/60">
              Status pendaftaran mengikuti verifikasi pembayaran oleh panitia.
            </p>

            <div className="mt-4">
              {daftar.length === 0 ? (
                <Empty>Belum ada pendaftaran. Mulai dari tahap Penyisihan.</Empty>
              ) : (
                <div className="space-y-3">
                  {daftar.map((p) => (
                    <Card key={p.id_pendaftaran} className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-mist">{p.nama_tahap}</h3>
                            <Badge tone={p.mode_pelaksanaan === "Online" ? "success" : "info"}>
                              {p.mode_pelaksanaan}
                            </Badge>
                            <Badge tone={TONE_STATUS[p.status_pendaftaran] ?? "neutral"}>
                              {p.status_pendaftaran}
                            </Badge>
                            {p.status_verifikasi ? (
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
                            ) : null}
                          </div>
                          <p className="mt-1.5 text-xs text-pale-sage/50">
                            Daftar {tanggal(p.tanggal_registrasi)} · biaya{" "}
                            {rupiah(p.biaya_pendaftaran)}
                          </p>
                          {p.skor !== null ? (
                            <p className="mt-1 text-xs text-pale-sage/60">
                              Skor <span className="font-mono-data text-mist">{p.skor}</span>
                              {p.peringkat ? ` · peringkat #${p.peringkat}` : null}
                            </p>
                          ) : null}
                        </div>

                        {p.status_pendaftaran === "Menunggu Pembayaran" ? (
                          <Link
                            href={`/peserta/pembayaran/${p.id_pendaftaran}`}
                            className="rounded-ui border border-mint/30 bg-mint/10 px-3 py-1.5 text-xs font-semibold text-mint hover:bg-mint/20"
                          >
                            Bayar sekarang
                          </Link>
                        ) : (
                          <Link
                            href={`/peserta/pembayaran/${p.id_pendaftaran}`}
                            className="text-xs font-semibold text-pale-sage/60 hover:text-mist"
                          >
                            Lihat tagihan →
                          </Link>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </WindowFrame>
      </div>
    </PageShell>
  );
}
