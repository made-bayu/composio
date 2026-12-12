import { Badge, Empty, SectionTitle } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { rupiah, waktu } from "@/lib/format";
import { listPendaftaran, listTahap } from "@/lib/queries/panitia";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pendaftaran" };

const TONE: Record<string, "success" | "warning" | "danger"> = {
  Terdaftar: "success",
  "Menunggu Pembayaran": "warning",
  Ditolak: "danger",
};

export default async function PanitiaPendaftaranPage({
  searchParams,
}: {
  searchParams: Promise<{ tahap?: string; status?: string }>;
}) {
  const { tahap: qTahap, status: qStatus } = await searchParams;
  const [tahap, rows] = await Promise.all([
    listTahap(),
    listPendaftaran({
      idTahap: qTahap ? Number(qTahap) : undefined,
      status: qStatus || undefined,
    }),
  ]);

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Pendaftaran"
        subtitle="Semua baris pendaftaran peserta per tahap, lengkap dengan status pembayaran dan skor."
      />

      <WindowFrame title="filter" bodyClassName="p-5">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="mb-1 block text-xs text-pale-sage/50">Tahap</span>
            <select name="tahap" defaultValue={qTahap ?? ""} className="field min-w-52">
              <option value="">Semua tahap</option>
              {tahap.map((t) => (
                <option key={t.id_tahap} value={t.id_tahap}>
                  {t.nama_tahap}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-xs text-pale-sage/50">Status pendaftaran</span>
            <select name="status" defaultValue={qStatus ?? ""} className="field min-w-52">
              <option value="">Semua status</option>
              <option value="Menunggu Pembayaran">Menunggu Pembayaran</option>
              <option value="Terdaftar">Terdaftar</option>
              <option value="Ditolak">Ditolak</option>
            </select>
          </label>
          <button
            type="submit"
            className="rounded-ui bg-emerald-action px-4 py-2 text-sm font-semibold text-white hover:bg-mint"
          >
            Terapkan
          </button>
        </form>
      </WindowFrame>

      <WindowFrame title="daftar-pendaftaran" bodyClassName="p-5">
        <SectionTitle
          title={`Hasil (${rows.length})`}
          subtitle="Query JOIN: pendaftaran + peserta + tahap_lomba + pembayaran + hasil + v_klasemen."
        />
        {rows.length === 0 ? (
          <Empty>Tidak ada pendaftaran pada filter ini.</Empty>
        ) : (
          <>
            <div className="space-y-2 md:hidden">
              {rows.map((r) => (
                <div
                  key={`m-${r.id_pendaftaran}`}
                  className="rounded-ui border border-hunter/40 bg-white/[0.02] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-mist">{r.nama_peserta}</p>
                      <p className="text-xs text-pale-sage/50">{r.asal_sekolah}</p>
                    </div>
                    <Badge tone={TONE[r.status_pendaftaran] ?? "neutral"}>
                      {r.status_pendaftaran}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-pale-sage/60">
                    {r.nama_tahap} · {waktu(r.tanggal_registrasi)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <Badge
                      tone={
                        r.status_verifikasi === "Lunas"
                          ? "success"
                          : r.status_verifikasi === "Ditolak"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {r.status_verifikasi ?? "belum bayar"}
                    </Badge>
                    <span className="font-mono-data text-mist">
                      {r.jumlah_bayar ? rupiah(r.jumlah_bayar) : "—"}
                    </span>
                    <span className="ml-auto font-mono-data text-pale-sage/60">
                      skor {r.skor ?? "-"} · #{r.peringkat ?? "-"}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-hunter/50 text-left text-xs text-pale-sage/50">
                  <th className="py-2">Peserta</th>
                  <th className="py-2">Sekolah</th>
                  <th className="py-2">Tahap</th>
                  <th className="py-2">Terdaftar</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Bayar</th>
                  <th className="py-2 text-right">Skor</th>
                  <th className="py-2 text-right">#</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id_pendaftaran} className="border-b border-hunter/30">
                    <td className="py-2 text-mist">{r.nama_peserta}</td>
                    <td className="py-2 text-pale-sage/60">{r.asal_sekolah}</td>
                    <td className="py-2 text-pale-sage/60">{r.nama_tahap}</td>
                    <td className="py-2 font-mono-data text-xs text-pale-sage/60">
                      {waktu(r.tanggal_registrasi)}
                    </td>
                    <td className="py-2">
                      <Badge tone={TONE[r.status_pendaftaran] ?? "neutral"}>
                        {r.status_pendaftaran}
                      </Badge>
                    </td>
                    <td className="py-2">
                      <span className="font-mono-data text-xs text-mist">
                        {r.status_verifikasi ?? "-"}
                      </span>
                      {r.jumlah_bayar ? (
                        <span className="ml-1 text-xs text-pale-sage/50">
                          {rupiah(r.jumlah_bayar)}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2 text-right font-mono-data text-mist">{r.skor ?? "-"}</td>
                    <td className="py-2 text-right font-mono-data text-soft-mint">
                      {r.peringkat ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </WindowFrame>
    </div>
  );
}
