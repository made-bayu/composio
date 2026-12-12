import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge, Card, PageShell } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { requireRole } from "@/lib/auth";
import { rupiah, tanggal } from "@/lib/format";
import { getPendaftaran } from "@/lib/queries/peserta";
import { bayarAction } from "../../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pembayaran" };

const METODE = [
  { value: "transfer", label: "Transfer bank" },
  { value: "e-wallet", label: "E-wallet" },
  { value: "virtual-account", label: "Virtual account" },
];

export default async function PembayaranPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const session = await requireRole("peserta");
  if (!session.pesertaId) redirect("/login");

  const { id } = await params;
  const { error, ok } = await searchParams;
  const pendaftaran = await getPendaftaran(Number(id), session.pesertaId);
  if (!pendaftaran) notFound();

  const pending = pendaftaran.status_verifikasi === "Pending";

  return (
    <PageShell size="lg">
      <div className="space-y-6">
        <WindowFrame title="peserta/pembayaran">
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-soft-mint/70">Tagihan</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-white">
                  {pendaftaran.nama_tahap}
                </h1>
                <p className="mt-1 text-sm text-pale-sage/60">
                  Didaftarkan {tanggal(pendaftaran.tanggal_registrasi)} · {pendaftaran.mode_pelaksanaan}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge
                  tone={
                    pendaftaran.status_pendaftaran === "Terdaftar"
                      ? "success"
                      : pendaftaran.status_pendaftaran === "Ditolak"
                        ? "danger"
                        : "warning"
                  }
                >
                  {pendaftaran.status_pendaftaran}
                </Badge>
                {pendaftaran.status_verifikasi ? (
                  <Badge
                    tone={
                      pendaftaran.status_verifikasi === "Lunas"
                        ? "success"
                        : pendaftaran.status_verifikasi === "Ditolak"
                          ? "danger"
                          : "warning"
                    }
                  >
                    Pembayaran {pendaftaran.status_verifikasi}
                  </Badge>
                ) : null}
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Card className="p-4">
                <dt className="text-xs text-pale-sage/50">Jumlah tagihan</dt>
                <dd className="mt-1 font-mono-data text-lg text-white">
                  {rupiah(pendaftaran.jumlah_bayar ?? pendaftaran.biaya_pendaftaran)}
                </dd>
              </Card>
              <Card className="p-4">
                <dt className="text-xs text-pale-sage/50">Metode dipilih</dt>
                <dd className="mt-1 text-sm text-mist">
                  {METODE.find((m) => m.value === pendaftaran.metode_pembayaran)?.label ?? "—"}
                </dd>
              </Card>
              <Card className="p-4">
                <dt className="text-xs text-pale-sage/50">Status verifikasi</dt>
                <dd className="mt-1 text-sm text-mist">
                  {pendaftaran.status_verifikasi ?? "Belum ada pembayaran"}
                </dd>
              </Card>
            </dl>

            {ok ? (
              <p className="mt-4 rounded-ui border border-ok-line bg-ok-bg px-3 py-2 text-sm text-ok-text">
                Metode pembayaran tersimpan. Panitia akan memverifikasi pembayaranmu.
              </p>
            ) : null}
            {error ? (
              <p className="mt-4 rounded-ui border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger-text">
                {error}
              </p>
            ) : null}
          </div>
        </WindowFrame>

        <WindowFrame title="peserta/konfirmasi-bayar" bodyClassName="p-5 sm:p-6">
          {pending ? (
            <>
              <h2 className="font-display text-lg font-bold text-white">Konfirmasi Pembayaran</h2>
              <p className="mt-1 text-sm text-pale-sage/60">
                Pilih metode yang kamu pakai. Nominal mengikuti biaya tahap dan tidak dapat diubah.
              </p>

              <form action={bayarAction} className="mt-4 space-y-4">
                <input type="hidden" name="id_pendaftaran" value={pendaftaran.id_pendaftaran} />
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-mist">Metode pembayaran</legend>
                  {METODE.map((m) => (
                    <label
                      key={m.value}
                      className="flex items-center gap-3 rounded-ui border border-hunter/40 bg-white/[0.02] px-3 py-2 text-sm text-mist"
                    >
                      <input
                        type="radio"
                        name="metode"
                        value={m.value}
                        required
                        defaultChecked={pendaftaran.metode_pembayaran === m.value}
                      />
                      {m.label}
                    </label>
                  ))}
                </fieldset>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="rounded-ui bg-emerald-action px-4 py-2 text-sm font-semibold text-white hover:bg-mint"
                  >
                    Simpan metode
                  </button>
                  <Link href="/peserta" className="text-sm font-semibold text-pale-sage/60 hover:text-mist">
                    ← Kembali ke dasbor
                  </Link>
                </div>
              </form>
            </>
          ) : (
            <div className="space-y-3">
              <h2 className="font-display text-lg font-bold text-white">Tidak ada tagihan aktif</h2>
              <p className="text-sm text-pale-sage/60">
                Pembayaran ini sudah diproses panitia dengan status{" "}
                <span className="font-semibold text-mist">
                  {pendaftaran.status_verifikasi ?? "—"}
                </span>
                .
              </p>
              <Link href="/peserta" className="text-sm font-semibold text-mint hover:text-pale-sage">
                ← Kembali ke dasbor
              </Link>
            </div>
          )}
        </WindowFrame>
      </div>
    </PageShell>
  );
}
