import Link from "next/link";
import { Badge, SectionTitle, Stat } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { rupiah } from "@/lib/format";
import { getKlasemen, getLaporan, getRingkasanPanitia } from "@/lib/queries/panitia";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ringkasan Panitia" };

export default async function PanitiaRingkasanPage() {
  const [ringkasan, laporan, klasemen] = await Promise.all([
    getRingkasanPanitia(),
    getLaporan(),
    getKlasemen(),
  ]);

  const perTahap = laporan.map((l) => {
    const baris = klasemen.filter((k) => k.id_tahap === l.id_tahap);
    return { ...l, baris };
  });

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Ringkasan"
        subtitle="Kondisi pendaftaran, pemasukan, dan klasemen terkini."
      />

      <WindowFrame title="indikator" bodyClassName="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Peserta" value={ringkasan.jumlah_peserta} hint="Akun terdaftar" />
          <Stat label="Pendaftaran" value={ringkasan.jumlah_pendaftaran} hint="Lintas tahap" />
          <Stat
            label="Menunggu verifikasi"
            value={ringkasan.menunggu_verifikasi}
            hint="Pembayaran Pending"
          />
          <Stat
            label="Omzet lunas"
            value={rupiah(ringkasan.omzet_lunas)}
            hint="Pembayaran terverifikasi"
          />
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <Stat
            label="Potensi omzet"
            value={rupiah(ringkasan.pending_nominal)}
            hint="Nominal pembayaran yang masih Pending"
          />
          <Stat
            label="Total pendaftaran"
            value={`${ringkasan.jumlah_pendaftaran} baris`}
            hint="Satu baris = satu peserta pada satu tahap"
          />
        </div>
      </WindowFrame>

      <WindowFrame title="rekap-keuangan" bodyClassName="p-5">
        <SectionTitle
          title="Rekap Keuangan per Tahap"
          subtitle="Sumber: view v_laporan_keuangan."
          action={
            <Link
              href="/panitia/laporan"
              className="text-sm font-semibold text-mint hover:text-pale-sage"
            >
              Laporan lengkap →
            </Link>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-hunter/50 text-left text-xs text-pale-sage/50">
                <th className="py-2">Tahap</th>
                <th className="py-2 text-right">Biaya</th>
                <th className="py-2 text-right">Pendaftar</th>
                <th className="py-2 text-right">Lunas</th>
                <th className="py-2 text-right">Pending</th>
                <th className="py-2 text-right">Omzet lunas</th>
              </tr>
            </thead>
            <tbody>
              {laporan.map((l) => (
                <tr key={l.id_tahap} className="border-b border-hunter/30">
                  <td className="py-2 text-mist">{l.nama_tahap}</td>
                  <td className="py-2 text-right font-mono-data text-mist">
                    {rupiah(l.biaya_pendaftaran)}
                  </td>
                  <td className="py-2 text-right font-mono-data text-mist">
                    {l.jumlah_pendaftar}
                  </td>
                  <td className="py-2 text-right font-mono-data text-mist">
                    {l.pembayaran_lunas}
                  </td>
                  <td className="py-2 text-right font-mono-data text-mist">
                    {l.pembayaran_pending}
                  </td>
                  <td className="py-2 text-right font-mono-data font-semibold text-white">
                    {rupiah(l.omzet_lunas)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </WindowFrame>

      {perTahap.map((t) => (
        <WindowFrame key={t.id_tahap} title={`klasemen · ${t.nama_tahap}`} bodyClassName="p-5">
          <SectionTitle
            title={`Klasemen ${t.nama_tahap}`}
            subtitle="Peringkat dihitung dinamis dengan DENSE_RANK(). Peringkat menentukan kelolosan ke tahap berikutnya."
          />
          {t.baris.length === 0 ? (
            <p className="text-sm text-pale-sage/50">Belum ada skor diinput.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-hunter/50 text-left text-xs text-pale-sage/50">
                    <th className="py-2">#</th>
                    <th className="py-2">Peserta</th>
                    <th className="py-2">Sekolah</th>
                    <th className="py-2 text-right">Skor</th>
                  </tr>
                </thead>
                <tbody>
                  {t.baris.map((k) => (
                    <tr key={k.id_peserta} className="border-b border-hunter/30">
                      <td className="py-2 font-mono-data text-soft-mint">{k.peringkat}</td>
                      <td className="py-2 text-mist">{k.nama_peserta}</td>
                      <td className="py-2 text-pale-sage/60">{k.asal_sekolah}</td>
                      <td className="py-2 text-right font-mono-data text-mist">{k.skor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </WindowFrame>
      ))}

      <div className="flex flex-wrap gap-2">
        <Badge tone="info">ppl · PostgreSQL / Supabase</Badge>
        <Badge tone="neutral">6 entitas · 3NF</Badge>
        <Badge tone="success">2 tahap lomba</Badge>
      </div>
    </div>
  );
}
