import Link from "next/link";
import { Badge, Empty, SectionTitle } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";
import { getKlasemen, getPendaftaranSiapSkor, listTahap } from "@/lib/queries/panitia";
import { inputSkorAction } from "../actions";
import { SkorForm } from "../forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hasil & Klasemen" };

export default async function PanitiaHasilPage({
  searchParams,
}: {
  searchParams: Promise<{ tahap?: string }>;
}) {
  const { tahap: qTahap } = await searchParams;
  const tahap = await listTahap();
  const aktif = qTahap ? Number(qTahap) : (tahap[0]?.id_tahap ?? 0);

  const [siap, klasemen] = await Promise.all([
    aktif ? getPendaftaranSiapSkor(aktif) : Promise.resolve([]),
    getKlasemen(aktif || undefined),
  ]);

  const tahapAktif = tahap.find((t) => t.id_tahap === aktif);

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Hasil & Klasemen"
        subtitle="Skor hanya bisa diinput untuk peserta yang sudah lunas dan terdaftar."
      />

      <WindowFrame title="pilih-tahap" bodyClassName="p-5">
        <div className="flex flex-wrap items-center gap-2">
          {tahap.map((t) => (
            <Link
              key={t.id_tahap}
              href={`/panitia/hasil?tahap=${t.id_tahap}`}
              className={`rounded-ui border px-3 py-1.5 text-sm font-semibold ${
                t.id_tahap === aktif
                  ? "border-mint/30 bg-mint/10 text-mint"
                  : "border-hunter/60 text-pale-sage/70 hover:bg-white/5 hover:text-white"
              }`}
            >
              {t.nama_tahap}
            </Link>
          ))}
        </div>
      </WindowFrame>

      <WindowFrame title="input-skor" bodyClassName="p-5">
        <SectionTitle
          title={`Input skor · ${tahapAktif?.nama_tahap ?? "-"}`}
          subtitle="Ubah nilai lalu simpan; skor baru langsung menggeser peringkat di klasemen."
        />
        {siap.length === 0 ? (
          <Empty>Tidak ada pendaftaran berstatus Terdaftar pada tahap ini.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-hunter/50 text-left text-xs text-pale-sage/50">
                  <th className="py-2">Peserta</th>
                  <th className="py-2">Sekolah</th>
                  <th className="py-2">Bayar</th>
                  <th className="py-2">Skor</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {siap.map((r) => (
                  <tr key={r.id_pendaftaran} className="border-b border-hunter/30">
                    <td className="py-2 text-mist">{r.nama_peserta}</td>
                    <td className="py-2 text-pale-sage/60">{r.asal_sekolah}</td>
                    <td className="py-2">
                      <Badge tone={r.status_verifikasi === "Lunas" ? "success" : "warning"}>
                        {r.status_verifikasi ?? "-"}
                      </Badge>
                    </td>
                    <td className="py-2 font-mono-data text-mist">{r.skor ?? "-"}</td>
                    <td className="py-2">
                      <SkorForm
                        action={inputSkorAction}
                        idPendaftaran={r.id_pendaftaran}
                        skor={r.skor}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </WindowFrame>

      <WindowFrame title="klasemen" bodyClassName="p-5">
        <SectionTitle
          title={`Klasemen · ${tahapAktif?.nama_tahap ?? "-"}`}
          subtitle="Peringkat dihitung ulang setiap kali skor berubah."
        />
        {klasemen.length === 0 ? (
          <Empty>Belum ada skor.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-hunter/50 text-left text-xs text-pale-sage/50">
                  <th className="py-2">#</th>
                  <th className="py-2">Peserta</th>
                  <th className="py-2">Sekolah</th>
                  <th className="py-2">TLX</th>
                  <th className="py-2 text-right">Skor</th>
                  <th className="py-2">Status lolos</th>
                </tr>
              </thead>
              <tbody>
                {klasemen.map((k) => {
                  const lolos = (tahapAktif?.kuota_lolos ?? 0) >= k.peringkat;
                  return (
                    <tr key={k.id_peserta} className="border-b border-hunter/30">
                      <td className="py-2 font-mono-data text-soft-mint">{k.peringkat}</td>
                      <td className="py-2 text-mist">{k.nama_peserta}</td>
                      <td className="py-2 text-pale-sage/60">{k.asal_sekolah}</td>
                      <td className="py-2 font-mono-data text-xs text-mint/80">{k.username_tlx}</td>
                      <td className="py-2 text-right font-mono-data text-mist">{k.skor}</td>
                      <td className="py-2">
                        <Badge tone={lolos ? "success" : "neutral"}>
                          {lolos ? "dalam kuota" : "di luar kuota"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </WindowFrame>
    </div>
  );
}
