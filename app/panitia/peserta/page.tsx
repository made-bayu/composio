import { Empty, SectionTitle } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { rupiah, tanggal } from "@/lib/format";
import { listPeserta } from "@/lib/queries/panitia";
import { hapusPesertaAction, simpanPesertaAction } from "../actions";
import { HapusButton, PesertaForm } from "../forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Peserta" };

export default async function PanitiaPesertaPage() {
  const rows = await listPeserta();

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Data Peserta"
        subtitle="Tambah peserta sekaligus membuat akun login (kata sandi awal composio123)."
      />

      <WindowFrame title="tambah-peserta" bodyClassName="p-5">
        <PesertaForm action={simpanPesertaAction} />
      </WindowFrame>

      <WindowFrame title="daftar-peserta" bodyClassName="p-5">
        <SectionTitle title={`Peserta (${rows.length})`} subtitle="Data peserta beserta keikutsertaannya." />
        {rows.length === 0 ? (
          <Empty>Belum ada peserta.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-hunter/50 text-left text-xs text-pale-sage/50">
                  <th className="py-2">Nama</th>
                  <th className="py-2">Sekolah</th>
                  <th className="py-2">Email / login</th>
                  <th className="py-2">TLX</th>
                  <th className="py-2">Telepon</th>
                  <th className="py-2">Daftar</th>
                  <th className="py-2 text-right">Pendaftaran</th>
                  <th className="py-2 text-right">Lunas</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id_peserta} className="border-b border-hunter/30">
                    <td className="py-2 text-mist">{p.nama_peserta}</td>
                    <td className="py-2 text-pale-sage/60">{p.asal_sekolah}</td>
                    <td className="py-2 font-mono-data text-xs text-pale-sage/60">
                      {p.login_key ?? p.email}
                    </td>
                    <td className="py-2 font-mono-data text-xs text-mint/80">
                      {p.username_tlx}
                    </td>
                    <td className="py-2 font-mono-data text-xs text-pale-sage/60">
                      {p.no_telepon}
                    </td>
                    <td className="py-2 font-mono-data text-xs text-pale-sage/60">
                      {tanggal(p.tanggal_daftar)}
                    </td>
                    <td className="py-2 text-right font-mono-data text-mist">
                      {p.jumlah_pendaftaran}
                    </td>
                    <td className="py-2 text-right font-mono-data text-mist">
                      {rupiah(p.total_lunas)}
                    </td>
                    <td className="py-2">
                      <HapusButton
                        action={hapusPesertaAction}
                        name="id_peserta"
                        value={p.id_peserta}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </WindowFrame>

      {rows.length > 0 ? (
        <WindowFrame title="ubah-peserta" bodyClassName="p-5">
          <SectionTitle title="Ubah Data Peserta" subtitle="Pilih peserta lalu simpan perubahan." />
          <div className="space-y-5">
            {rows.slice(0, 3).map((p) => (
              <div key={p.id_peserta} className="rounded-ui border border-hunter/40 bg-white/[0.02] p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-soft-mint/70">
                  #{p.id_peserta} · {p.nama_peserta}
                </p>
                <PesertaForm action={simpanPesertaAction} nilai={p} />
              </div>
            ))}
          </div>
        </WindowFrame>
      ) : null}
    </div>
  );
}
