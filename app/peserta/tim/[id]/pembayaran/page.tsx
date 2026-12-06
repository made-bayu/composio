import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { getPembayaran } from "@/lib/queries/peserta";
import { rupiah, waktu } from "@/lib/format";
import { kirimPembayaranAction } from "../../../actions";
import { PembayaranForm } from "../../../forms";
import { Badge, Card, SectionTitle } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PembayaranPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireRole("mahasiswa");
  const timId = Number((await params).id);

  const tim = await queryOne<{
    tim_id: number;
    nama_tim: string;
    nama_cabang: string;
    biaya_daftar: string;
  }>(
    `select t.tim_id, t.nama_tim, c.nama_cabang, c.biaya_daftar::text
       from tim t join cabang_lomba c on c.cabang_id = t.cabang_id
      where t.tim_id = $1
        and exists (select 1 from anggota_tim a where a.tim_id = t.tim_id and a.nrp = $2)`,
    [timId, session.mahasiswaNrp],
  );

  if (!tim) notFound();

  const riwayat = await getPembayaran(timId);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <Link href="/peserta" className="text-xs font-semibold text-emerald-action">
          ← Dasbor peserta
        </Link>
        <h1 className="font-display text-2xl font-bold text-pine mt-2">
          Pembayaran · {tim.nama_tim}
        </h1>
        <p className="text-sm text-hunter mt-1">
          {tim.nama_cabang} · biaya {rupiah(tim.biaya_daftar)}
        </p>
      </div>

      <Card className="p-6">
        <SectionTitle title="Kirim bukti pembayaran" />
        <PembayaranForm
          action={kirimPembayaranAction}
          timId={tim.tim_id}
          jumlah={tim.biaya_daftar}
        />
      </Card>

      <Card className="p-5">
        <SectionTitle title="Riwayat" />
        {riwayat.length === 0 ? (
          <p className="text-sm text-hunter">Belum ada pembayaran.</p>
        ) : (
          <ul className="divide-y divide-pale-sage">
            {riwayat.map((p) => (
              <li key={p.pembayaran_id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-mono-data text-pine">{rupiah(p.jumlah)}</p>
                  <p className="text-xs text-hunter">
                    {p.metode ?? "-"} · {waktu(p.tgl_bayar)}
                  </p>
                </div>
                <Badge
                  tone={
                    p.status === "terverifikasi"
                      ? "success"
                      : p.status === "ditolak"
                        ? "danger"
                        : "warning"
                  }
                >
                  {p.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
