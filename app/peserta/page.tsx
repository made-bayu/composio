import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getDasborPeserta } from "@/lib/queries/peserta";
import { rupiah } from "@/lib/format";
import { Badge, Card, Empty, PageShell, SectionTitle, Stat } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dasbor Peserta" };

export default async function PesertaPage() {
  const session = await requireRole("mahasiswa");
  const nrp = session.mahasiswaNrp as string;

  const { profil: mhs, tims, partisipasi, pembayaran } = await getDasborPeserta(nrp);

  const terverifikasi = tims.filter((t) => t.terdaftar_resmi).length;

  return (
    <PageShell size="xl">
      <div className="space-y-6">
        <WindowFrame title="peserta/dasbor" bodyClassName="p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-pale-sage/50 uppercase tracking-wide">Peserta</p>
              <h1 className="font-display text-2xl font-bold text-white mt-1">
                {mhs?.nama_lengkap ?? session.displayName}
              </h1>
              <p className="text-sm text-pale-sage/60 mt-1">
                {mhs ? `${mhs.nrp} · ${mhs.departemen} · Angkatan ${mhs.angkatan}` : nrp}
              </p>
            </div>
            <div className="flex gap-3">
              <Stat label="Tim saya" value={tims.length} />
              <Stat label="Terverifikasi" value={terverifikasi} />
            </div>
          </div>
        </WindowFrame>

        <WindowFrame title="tim-saya" bodyClassName="p-5 sm:p-6">
          <SectionTitle
            title="Tim Saya"
            subtitle="Tim yang Anda ikuti beserta status pendaftaran."
            action={
              <Link
                href="/peserta/daftar"
                className="px-4 py-2 rounded-ui bg-emerald-action text-white text-sm font-semibold hover:bg-mint"
              >
                + Daftar Tim
              </Link>
            }
          />
          {tims.length === 0 ? (
            <Empty>
              Belum ada tim.{" "}
              <Link href="/peserta/daftar" className="text-mint font-semibold">
                Daftarkan tim pertama
              </Link>
              .
            </Empty>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {tims.map((t) => (
                <Card key={t.tim_id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-white">{t.nama_tim}</h3>
                      <p className="text-xs text-pale-sage/50">{t.nama_cabang}</p>
                    </div>
                    <Badge
                      tone={
                        t.status_bayar === "terverifikasi"
                          ? "success"
                          : t.status_bayar === "ditolak"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {t.status_bayar ?? "belum bayar"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Link
                      href={`/peserta/tim/${t.tim_id}/pembayaran`}
                      className="px-3 py-1.5 rounded-ui border border-hunter/60 font-semibold text-pale-sage/80 hover:bg-white/5 hover:text-white"
                    >
                      Pembayaran
                    </Link>
                    <Link
                      href={`/peserta/tim/${t.tim_id}/submisi`}
                      className="px-3 py-1.5 rounded-ui border border-hunter/60 font-semibold text-pale-sage/80 hover:bg-white/5 hover:text-white"
                    >
                      Babak & Submisi
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </WindowFrame>

        {tims.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <WindowFrame title="babak" bodyClassName="p-5">
              <h2 className="font-display font-bold text-white">Babak</h2>
              {partisipasi.length === 0 ? (
                <p className="text-sm text-pale-sage/60 mt-3">
                  Tim belum dimasukkan ke babak. Menunggu verifikasi panitia.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {partisipasi.map((p) => (
                    <li
                      key={p.partisipasi_id}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-mist">
                        {p.urutan}. {p.nama_tahap}
                      </span>
                      <Badge
                        tone={
                          p.status === "lolos"
                            ? "success"
                            : p.status === "gugur"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {p.status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </WindowFrame>

            <WindowFrame title="pembayaran" bodyClassName="p-5">
              <h2 className="font-display font-bold text-white">Pembayaran</h2>
              {pembayaran.length === 0 ? (
                <p className="text-sm text-pale-sage/60 mt-3">Belum ada pembayaran.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {pembayaran.map((p) => (
                    <li
                      key={p.pembayaran_id}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="font-mono-data text-mist">{rupiah(p.jumlah)}</span>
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
                    </li>
                  ))}
                </ul>
              )}
            </WindowFrame>
          </div>
        ) : null}
      </div>
    </PageShell>
  );
}
