import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getCabang } from "@/lib/queries/public";
import { daftarTimAction } from "../actions";
import { DaftarTimForm } from "../forms";
import { Card } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Daftar Tim" };

export default async function DaftarTimPage() {
  await requireRole("mahasiswa");
  const cabang = await getCabang();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <Link href="/peserta" className="text-xs font-semibold text-emerald-action">
          ← Dasbor peserta
        </Link>
        <h1 className="font-display text-2xl font-bold text-pine mt-2">Daftar Tim</h1>
        <p className="text-sm text-hunter mt-1">
          Data tim dan anggota disimpan dalam satu transaksi. Kuota, batas waktu, dan
          aturan keanggotaan diperiksa basis data.
        </p>
      </div>

      <Card className="p-6">
        <DaftarTimForm
          action={daftarTimAction}
          cabang={cabang.map((c) => ({
            cabang_id: c.cabang_id,
            nama_cabang: c.nama_cabang,
            min_anggota: c.min_anggota,
            maks_anggota: c.maks_anggota,
            sisa_kuota: c.sisa_kuota,
          }))}
        />
      </Card>
    </div>
  );
}
