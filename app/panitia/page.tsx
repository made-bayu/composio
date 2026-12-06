import { getLaporan, getRingkasanPanitia } from "@/lib/queries/panitia";
import { rupiah } from "@/lib/format";
import { Card, Empty, SectionTitle, Stat } from "@/components/ui";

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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Tim" value={ringkasan.tim} />
        <Stat label="Menunggu verifikasi" value={ringkasan.menunggu} />
        <Stat label="Terverifikasi" value={ringkasan.terverifikasi} />
        <Stat label="Ditolak" value={ringkasan.ditolak} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Stat label="Pemasukan pendaftaran" value={rupiah(ringkasan.pemasukan)} hint="Pembayaran terverifikasi" />
        <Stat label="Pemasukan sponsor" value={rupiah(ringkasan.sponsor)} hint="Seluruh kontrak" />
      </div>

      <Card className="p-5">
        <SectionTitle title="Rekap Pemasukan" />
        {laporan.pemasukan.length === 0 ? (
          <Empty>Belum ada data.</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-hunter border-b border-pale-sage">
                <th className="py-2">Tahun</th>
                <th className="py-2 text-right">Pendaftaran</th>
                <th className="py-2 text-right">Sponsor</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {laporan.pemasukan.map((row) => (
                <tr key={row.tahun} className="border-b border-pale-sage/60">
                  <td className="py-2 font-mono-data">{row.tahun}</td>
                  <td className="py-2 text-right font-mono-data">{rupiah(row.pemasukan_pendaftaran)}</td>
                  <td className="py-2 text-right font-mono-data">{rupiah(row.pemasukan_sponsor)}</td>
                  <td className="py-2 text-right font-mono-data font-semibold">{rupiah(row.total_pemasukan)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card className="p-5">
        <SectionTitle title="Partisipasi per Departemen" />
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-hunter border-b border-pale-sage">
              <th className="py-2">Departemen</th>
              <th className="py-2 text-right">Peserta</th>
              <th className="py-2 text-right">Tim</th>
            </tr>
          </thead>
          <tbody>
            {laporan.departemen.map((d) => (
              <tr key={d.nama_departemen} className="border-b border-pale-sage/60">
                <td className="py-2">
                  <span className="text-pine">{d.nama_departemen}</span>
                  <span className="block text-xs text-hunter">{d.fakultas}</span>
                </td>
                <td className="py-2 text-right font-mono-data">{d.jumlah_peserta}</td>
                <td className="py-2 text-right font-mono-data">{d.jumlah_tim}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="p-5">
        <SectionTitle title="Statistik Submisi" subtitle="Per bahasa dan verdict." />
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-hunter border-b border-pale-sage">
              <th className="py-2">Bahasa</th>
              <th className="py-2">Verdict</th>
              <th className="py-2 text-right">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {laporan.submisi.map((s) => (
              <tr key={`${s.nama_bahasa}-${s.verdict}`} className="border-b border-pale-sage/60">
                <td className="py-2 font-mono-data">
                  {s.nama_bahasa} {s.versi}
                </td>
                <td className="py-2 font-mono-data">{s.verdict}</td>
                <td className="py-2 text-right font-mono-data">{s.jumlah}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
