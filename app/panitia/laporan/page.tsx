import { SectionTitle, Stat } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { rupiah, tanggal } from "@/lib/format";
import { getKlasemen, getLaporan, getRingkasanPanitia, listPeserta } from "@/lib/queries/panitia";

export const dynamic = "force-dynamic";
export const metadata = { title: "Laporan" };

export default async function PanitiaLaporanPage() {
  const [ringkasan, laporan, peserta, klasemen] = await Promise.all([
    getRingkasanPanitia(),
    getLaporan(),
    listPeserta(),
    getKlasemen(),
  ]);

  const perSekolah = peserta.reduce<Record<string, number>>((acc, p) => {
    acc[p.asal_sekolah] = (acc[p.asal_sekolah] ?? 0) + 1;
    return acc;
  }, {});
  const sekolah = Object.entries(perSekolah).sort((a, b) => b[1] - a[1]);

  const totalOmzet = laporan.reduce((s, l) => s + Number(l.omzet_lunas), 0);

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Laporan"
        subtitle="Rekap keuangan, partisipasi, dan klasemen."
      />

      <WindowFrame title="ringkasan-global" bodyClassName="p-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Total peserta" value={ringkasan.jumlah_peserta} />
          <Stat label="Total pendaftaran" value={ringkasan.jumlah_pendaftaran} />
          <Stat label="Omzet lunas" value={rupiah(totalOmzet)} hint="Seluruh tahap" />
          <Stat label="Menunggu verifikasi" value={ringkasan.menunggu_verifikasi} />
        </div>
      </WindowFrame>

      <WindowFrame title="laporan-keuangan" bodyClassName="p-5">
        <SectionTitle
          title="Keuangan per Tahap"
          subtitle="Total pendapatan per tahap berdasarkan status pembayaran."
        />
        <div className="space-y-2 md:hidden">
          {laporan.map((l) => (
            <div
              key={`m-${l.id_tahap}`}
              className="rounded-ui border border-hunter/40 bg-white/[0.02] p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-mist">{l.nama_tahap}</p>
                  <p className="text-xs text-pale-sage/50">Tarif {rupiah(l.biaya_pendaftaran)}</p>
                </div>
                <p className="font-mono-data text-sm text-white">{rupiah(l.omzet_lunas)}</p>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-2 text-center text-xs">
                <div>
                  <p className="font-mono-data text-mist">{l.jumlah_pendaftar}</p>
                  <p className="text-pale-sage/40">daftar</p>
                </div>
                <div>
                  <p className="font-mono-data text-ok-text">{l.pembayaran_lunas}</p>
                  <p className="text-pale-sage/40">lunas</p>
                </div>
                <div>
                  <p className="font-mono-data text-warn-text">{l.pembayaran_pending}</p>
                  <p className="text-pale-sage/40">pending</p>
                </div>
                <div>
                  <p className="font-mono-data text-danger-text">{l.pembayaran_ditolak}</p>
                  <p className="text-pale-sage/40">tolak</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-hunter/50 text-left text-xs text-pale-sage/50">
                <th className="py-2">Tahap</th>
                <th className="py-2 text-right">Biaya</th>
                <th className="py-2 text-right">Pendaftar</th>
                <th className="py-2 text-right">Lunas</th>
                <th className="py-2 text-right">Pending</th>
                <th className="py-2 text-right">Ditolak</th>
                <th className="py-2 text-right">Omzet lunas</th>
                <th className="py-2 text-right">Potensi</th>
                <th className="py-2 text-right">Rata bayar</th>
              </tr>
            </thead>
            <tbody>
              {laporan.map((l) => (
                <tr key={l.id_tahap} className="border-b border-hunter/30">
                  <td className="py-2 text-mist">{l.nama_tahap}</td>
                  <td className="py-2 text-right font-mono-data text-mist">
                    {rupiah(l.biaya_pendaftaran)}
                  </td>
                  <td className="py-2 text-right font-mono-data text-mist">{l.jumlah_pendaftar}</td>
                  <td className="py-2 text-right font-mono-data text-ok-text">
                    {l.pembayaran_lunas}
                  </td>
                  <td className="py-2 text-right font-mono-data text-warn-text">
                    {l.pembayaran_pending}
                  </td>
                  <td className="py-2 text-right font-mono-data text-danger-text">
                    {l.pembayaran_ditolak}
                  </td>
                  <td className="py-2 text-right font-mono-data font-semibold text-white">
                    {rupiah(l.omzet_lunas)}
                  </td>
                  <td className="py-2 text-right font-mono-data text-pale-sage/70">
                    {rupiah(l.potensi_omzet)}
                  </td>
                  <td className="py-2 text-right font-mono-data text-pale-sage/70">
                    {rupiah(l.rata_bayar_lunas)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="pt-3 text-xs font-semibold uppercase text-soft-mint/70" colSpan={6}>
                  Total omzet lunas
                </td>
                <td className="pt-3 text-right font-mono-data font-bold text-white">
                  {rupiah(totalOmzet)}
                </td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </WindowFrame>

      <WindowFrame title="partisipasi-sekolah" bodyClassName="p-5">
        <SectionTitle
          title="Peserta per Sekolah"
          subtitle="Jumlah pendaftar unik dari tiap sekolah."
        />
        <ul className="divide-y divide-hunter/40">
          {sekolah.map(([nama, jumlah]) => (
            <li key={nama} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="text-mist">{nama}</span>
              <span className="font-mono-data text-pale-sage/70">{jumlah} peserta</span>
            </li>
          ))}
        </ul>
      </WindowFrame>

      <WindowFrame title="klasemen-lengkap" bodyClassName="p-5">
        <SectionTitle
          title="Klasemen Seluruh Tahap"
          subtitle="Peringkat peserta di setiap tahap."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-hunter/50 text-left text-xs text-pale-sage/50">
                <th className="py-2">Tahap</th>
                <th className="py-2">#</th>
                <th className="py-2">Peserta</th>
                <th className="py-2">Sekolah</th>
                <th className="py-2">TLX</th>
                <th className="py-2 text-right">Skor</th>
              </tr>
            </thead>
            <tbody>
              {klasemen.map((k) => (
                <tr key={`${k.id_tahap}-${k.id_peserta}`} className="border-b border-hunter/30">
                  <td className="py-2 text-pale-sage/60">{k.nama_tahap}</td>
                  <td className="py-2 font-mono-data text-soft-mint">{k.peringkat}</td>
                  <td className="py-2 text-mist">{k.nama_peserta}</td>
                  <td className="py-2 text-pale-sage/60">{k.asal_sekolah}</td>
                  <td className="py-2 font-mono-data text-xs text-mint/80">{k.username_tlx}</td>
                  <td className="py-2 text-right font-mono-data text-mist">{k.skor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </WindowFrame>

      <p className="text-xs text-pale-sage/40">
        Dicetak {tanggal(new Date())} · Composio · Proyek Akhir Basis Data.
      </p>
    </div>
  );
}
