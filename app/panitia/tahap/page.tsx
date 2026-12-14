import { Badge, Empty, SectionTitle } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { rupiah, tanggal } from "@/lib/format";
import { listTahap } from "@/lib/queries/panitia";
import { hapusTahapAction, simpanTahapAction } from "../actions";
import { HapusButton, TahapForm } from "../forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tahap Lomba" };

export default async function PanitiaTahapPage() {
  const rows = await listTahap();

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Tahap Lomba"
        subtitle="Master data babak: biaya pendaftaran, kuota lolos, dan rentang tanggal."
      />

      <WindowFrame title="tambah-tahap" bodyClassName="p-5">
        <TahapForm action={simpanTahapAction} />
      </WindowFrame>

      <WindowFrame title="daftar-tahap" bodyClassName="p-5">
        <SectionTitle title={`Tahap (${rows.length})`} subtitle="Babak lomba beserta jumlah pendaftar." />
        {rows.length === 0 ? (
          <Empty>Belum ada tahap lomba.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hunter/50 text-left text-xs text-pale-sage/50">
                  <th className="py-2">Tahap</th>
                  <th className="py-2">Mode</th>
                  <th className="py-2 text-right">Biaya</th>
                  <th className="py-2 text-right">Kuota</th>
                  <th className="py-2">Jadwal</th>
                  <th className="py-2 text-right">Daftar</th>
                  <th className="py-2 text-right">Terdaftar</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id_tahap} className="border-b border-hunter/30">
                    <td className="py-2 text-mist">{t.nama_tahap}</td>
                    <td className="py-2">
                      <Badge tone={t.mode_pelaksanaan === "Online" ? "success" : "info"}>
                        {t.mode_pelaksanaan}
                      </Badge>
                    </td>
                    <td className="py-2 text-right font-mono-data text-mist">
                      {rupiah(t.biaya_pendaftaran)}
                    </td>
                    <td className="py-2 text-right font-mono-data text-mist">{t.kuota_lolos}</td>
                    <td className="py-2 font-mono-data text-xs text-pale-sage/60">
                      {tanggal(t.tanggal_mulai)} – {tanggal(t.tanggal_selesai)}
                    </td>
                    <td className="py-2 text-right font-mono-data text-mist">
                      {t.jumlah_pendaftar}
                    </td>
                    <td className="py-2 text-right font-mono-data text-mist">
                      {t.jumlah_terdaftar}
                    </td>
                    <td className="py-2">
                      <HapusButton action={hapusTahapAction} name="id_tahap" value={t.id_tahap} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </WindowFrame>

      {rows.length > 0 ? (
        <WindowFrame title="ubah-tahap" bodyClassName="p-5">
          <SectionTitle title="Ubah Tahap" subtitle="Perubahan berlaku langsung ke halaman publik." />
          <div className="space-y-5">
            {rows.map((t) => (
              <div key={t.id_tahap} className="rounded-ui border border-hunter/40 bg-white/[0.02] p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-soft-mint/70">
                  #{t.id_tahap} · {t.nama_tahap}
                </p>
                <TahapForm action={simpanTahapAction} nilai={t} />
              </div>
            ))}
          </div>
        </WindowFrame>
      ) : null}
    </div>
  );
}
