import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getTimMahasiswa, getMahasiswaByNrp, getPartisipasiTim, getPembayaran } from "@/lib/queries/peserta";
import { rupiah } from "@/lib/format";
import { Badge, Card, Empty, SectionTitle, Stat } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dasbor Peserta" };

export default async function PesertaPage() {
  const session = await requireRole("mahasiswa");
  const nrp = session.mahasiswaNrp as string;

  const [mhs, tims] = await Promise.all([
    getMahasiswaByNrp(nrp),
    getTimMahasiswa(nrp),
  ]);

  const aktif = tims[0] ?? null;
  const [partisipasi, pembayaran] = aktif
    ? await Promise.all([getPartisipasiTim(aktif.tim_id), getPembayaran(aktif.tim_id)])
    : [[], []];

  const terverifikasi = tims.filter((t) => t.terdaftar_resmi).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="bg-white border border-pale-sage rounded-ui p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-hunter uppercase tracking-wide">Peserta</p>
          <h1 className="font-display text-2xl font-bold text-pine mt-1">
            {mhs?.nama_lengkap ?? session.displayName}
          </h1>
          <p className="text-sm text-hunter mt-1">
            {mhs ? `${mhs.nrp} · ${mhs.departemen} · Angkatan ${mhs.angkatan}` : nrp}
          </p>
        </div>
        <div className="flex gap-3">
          <Stat label="Tim saya" value={tims.length} />
          <Stat label="Terverifikasi" value={terverifikasi} />
        </div>
      </div>

      <section>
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
            <Link href="/peserta/daftar" className="text-emerald-action font-semibold">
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
                    <h3 className="font-display font-bold text-pine">{t.nama_tim}</h3>
                    <p className="text-xs text-hunter">{t.nama_cabang}</p>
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
                    className="px-3 py-1.5 rounded-ui border border-pale-sage font-semibold text-forest hover:bg-mist/60"
                  >
                    Pembayaran
                  </Link>
                  <Link
                    href={`/peserta/tim/${t.tim_id}/submisi`}
                    className="px-3 py-1.5 rounded-ui border border-pale-sage font-semibold text-forest hover:bg-mist/60"
                  >
                    Babak & Submisi
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {aktif ? (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5">
            <h2 className="font-display font-bold text-pine">Babak</h2>
            {partisipasi.length === 0 ? (
              <p className="text-sm text-hunter mt-3">
                Tim belum dimasukkan ke babak. Menunggu verifikasi panitia.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {partisipasi.map((p) => (
                  <li
                    key={p.partisipasi_id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-pine">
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
          </Card>

          <Card className="p-5">
            <h2 className="font-display font-bold text-pine">Pembayaran</h2>
            {pembayaran.length === 0 ? (
              <p className="text-sm text-hunter mt-3">Belum ada pembayaran.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {pembayaran.map((p) => (
                  <li
                    key={p.pembayaran_id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="font-mono-data text-pine">{rupiah(p.jumlah)}</span>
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
          </Card>
        </section>
      ) : null}
    </div>
  );
}
