import { getLaporan, getRingkasanPanitia } from "@/lib/queries/panitia";
import { rupiah } from "@/lib/format";
import { Empty, SectionTitle, Stat } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ringkasan Panitia" };

export default async function PanitiaRingkasanPage() {
  const [ringkasan, laporan] = await Promise.all([
    getRingkasanPanitia(),
    getLaporan(),
  ]);

  return (
    <div className="space-y-6">
      <SectionTitle title="Ringkasan" subtitle="Kondisi pendaftaran dan pemasukan." />

      <WindowFrame title="indikator" bodyClassName="p-5 space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat label="Tim" value={ringkasan.tim} />
          <Stat label="Menunggu verifikasi" value={ringkasan.menunggu} />
          <Stat label="Terverifikasi" value={ringkasan.terverifikasi} />
          <Stat label="Ditolak" value={ringkasan.ditolak} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <Stat label="Pemasukan pendaftaran" value={rupiah(ringkasan.pemasukan)} hint="Pembayaran terverifikasi" />
          <Stat label="Pemasukan sponsor" value={rupiah(ringkasan.sponsor)} hint="Seluruh kontrak" />
        </div>
      </WindowFrame>

      <WindowFrame title="rekap-pemasukan" bodyClassName="p-5">
        <SectionTitle title="Rekap Pemasukan" />
        {laporan.pemasukan.length === 0 ? (
          <Empty>Belum ada data.</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-pale-sage/50 border-b border-hunter/50">
                <th className="py-2">Tahun</th>
                <th className="py-2 text-right">Pendaftaran</th>
                <th className="py-2 text-right">Sponsor</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {laporan.pemasukan.map((row) => (
                <tr key={row.tahun} className="border-b border-hunter/30">
                  <td className="py-2 font-mono-data text-mist">{row.tahun}</td>
                  <td className="py-2 text-right font-mono-data text-mist">{rupiah(row.pemasukan_pendaftaran)}</td>
                  <td className="py-2 text-right font-mono-data text-mist">{rupiah(row.pemasukan_sponsor)}</td>
                  <td className="py-2 text-right font-mono-data font-semibold text-white">{rupiah(row.total_pemasukan)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </WindowFrame>

      <WindowFrame title="partisipasi-departemen" bodyClassName="p-5">
        <SectionTitle title="Partisipasi per Departemen" />
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-pale-sage/50 border-b border-hunter/50">
              <th className="py-2">Departemen</th>
              <th className="py-2 text-right">Peserta</th>
              <th className="py-2 text-right">Tim</th>
            </tr>
          </thead>
          <tbody>
            {laporan.departemen.map((d) => (
              <tr key={d.nama_departemen} className="border-b border-hunter/30">
                <td className="py-2">
                  <span className="text-mist">{d.nama_departemen}</span>
                  <span className="block text-xs text-pale-sage/50">{d.fakultas}</span>
                </td>
                <td className="py-2 text-right font-mono-data text-mist">{d.jumlah_peserta}</td>
                <td className="py-2 text-right font-mono-data text-mist">{d.jumlah_tim}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </WindowFrame>

      <WindowFrame title="statistik-submisi" bodyClassName="p-5">
        <SectionTitle title="Statistik Submisi" subtitle="Per bahasa dan verdict." />
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-pale-sage/50 border-b border-hunter/50">
              <th className="py-2">Bahasa</th>
              <th className="py-2">Verdict</th>
              <th className="py-2 text-right">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {laporan.submisi.map((s) => (
              <tr key={`${s.nama_bahasa}-${s.verdict}`} className="border-b border-hunter/30">
                <td className="py-2 font-mono-data text-mist">
                  {s.nama_bahasa} {s.versi}
                </td>
                <td className="py-2 font-mono-data text-mist">{s.verdict}</td>
                <td className="py-2 text-right font-mono-data text-mist">{s.jumlah}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </WindowFrame>
    </div>
  );
}
