import { getPartisipasiPanitia } from "@/lib/queries/panitia";
import { promosikanAction, statusPartisipasiAction } from "../actions";
import { PromosiButton, StatusSelect } from "../forms";
import { Badge, Empty, SectionTitle } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";
export const metadata = { title: "Manajemen Babak" };

export default async function PanitiaBabakPage() {
  const rows = await getPartisipasiPanitia();

  const grouped = rows.reduce<Record<string, typeof rows>>((acc, row) => {
    const key = `${row.nama_cabang} · Babak ${row.urutan} — ${row.nama_tahap}`;
    acc[key] = acc[key] ?? [];
    acc[key].push(row);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Manajemen Babak"
        subtitle="Ubah status kelolosan. Babak berikutnya hanya bisa diisi setelah tim lolos."
      />

      {Object.keys(grouped).length === 0 ? (
        <Empty>Belum ada partisipasi babak.</Empty>
      ) : (
        Object.entries(grouped).map(([judul, items]) => (
          <WindowFrame key={judul} title={judul} bodyClassName="p-5">
            <h2 className="font-display font-bold text-white mb-3">{judul}</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-pale-sage/50 border-b border-hunter/50">
                  <th className="py-2">Tim</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.partisipasi_id} className="border-b border-hunter/30">
                    <td className="py-2 font-semibold text-mist">{row.nama_tim}</td>
                    <td className="py-2">
                      <Badge
                        tone={
                          row.status === "lolos"
                            ? "success"
                            : row.status === "gugur"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {row.status}
                      </Badge>
                    </td>
                    <td className="py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusSelect
                          action={statusPartisipasiAction}
                          partisipasiId={row.partisipasi_id}
                          status={row.status}
                        />
                        {row.status === "lolos" ? (
                          <PromosiButton
                            action={promosikanAction}
                            timId={row.tim_id}
                            tahapId={row.tahap_id}
                          />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </WindowFrame>
        ))
      )}
    </div>
  );
}
