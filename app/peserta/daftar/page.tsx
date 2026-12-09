import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getCabang } from "@/lib/queries/public";
import { daftarTimAction } from "../actions";
import { DaftarTimForm } from "../forms";
import { PageShell } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";
export const metadata = { title: "Daftar Tim" };

export default async function DaftarTimPage() {
  await requireRole("mahasiswa");
  const cabang = await getCabang();

  return (
    <PageShell size="sm">
      <WindowFrame title="peserta/daftar" bodyClassName="p-6 sm:p-8 space-y-6">
        <div>
          <Link href="/peserta" className="text-xs font-semibold text-mint hover:text-pale-sage">
            ← Dasbor peserta
          </Link>
          <h1 className="font-display text-2xl font-bold text-white mt-2">Daftar Tim</h1>
          <p className="text-sm text-pale-sage/60 mt-1">
            Data tim dan anggota disimpan dalam satu transaksi. Kuota, batas waktu, dan
            aturan keanggotaan diperiksa basis data.
          </p>
        </div>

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
      </WindowFrame>
    </PageShell>
  );
}
