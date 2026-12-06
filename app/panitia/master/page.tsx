import { getMasterRingkas } from "@/lib/queries/panitia";
import {
  tambahJuriAction,
  tambahMahasiswaAction,
  tambahSponsorAction,
} from "../actions";
import {
  TambahJuriForm,
  TambahMahasiswaForm,
  TambahSponsorForm,
} from "../forms";
import { Badge, Card, SectionTitle } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Data Master" };

export default async function PanitiaMasterPage() {
  const { departemen, mahasiswa, juri, sponsor } = await getMasterRingkas();

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Data Master"
        subtitle="Menambah mahasiswa atau juri sekaligus membuat akun login."
      />

      <Card className="p-5">
        <SectionTitle title="Tambah Mahasiswa" subtitle="Akun otomatis dibuat. Kata sandi awal: composio123." />
        <TambahMahasiswaForm action={tambahMahasiswaAction} departemen={departemen} />
      </Card>

      <Card className="p-5">
        <SectionTitle title="Tambah Juri" subtitle="login_key = email juri." />
        <TambahJuriForm action={tambahJuriAction} />
      </Card>

      <Card className="p-5">
        <SectionTitle title="Tambah Sponsor" />
        <TambahSponsorForm action={tambahSponsorAction} />
      </Card>

      <Card className="p-5">
        <SectionTitle title="Departemen" />
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-hunter border-b border-pale-sage">
              <th className="py-2">Departemen</th>
              <th className="py-2">Fakultas</th>
              <th className="py-2 text-right">Mahasiswa</th>
            </tr>
          </thead>
          <tbody>
            {departemen.map((d) => (
              <tr key={d.departemen_id} className="border-b border-pale-sage/60">
                <td className="py-2 text-pine">{d.nama_departemen}</td>
                <td className="py-2 text-hunter">{d.fakultas}</td>
                <td className="py-2 text-right font-mono-data">{d.jumlah}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="p-5">
        <SectionTitle title={`Mahasiswa (${mahasiswa.length})`} />
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-hunter border-b border-pale-sage">
              <th className="py-2">NRP</th>
              <th className="py-2">Nama</th>
              <th className="py-2">Departemen</th>
              <th className="py-2 text-right">Angkatan</th>
            </tr>
          </thead>
          <tbody>
            {mahasiswa.map((m) => (
              <tr key={m.nrp} className="border-b border-pale-sage/60">
                <td className="py-2 font-mono-data">{m.nrp}</td>
                <td className="py-2 text-pine">{m.nama_lengkap}</td>
                <td className="py-2 text-hunter">{m.departemen}</td>
                <td className="py-2 text-right font-mono-data">{m.angkatan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="p-5">
        <SectionTitle title={`Juri (${juri.length})`} />
        <ul className="divide-y divide-pale-sage">
          {juri.map((j) => (
            <li key={j.juri_id} className="py-2 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-pine">{j.nama_juri}</p>
                <p className="text-xs text-hunter font-mono-data">{j.email}</p>
              </div>
              <Badge tone="info">{j.asal}</Badge>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-5">
        <SectionTitle title={`Sponsor (${sponsor.length})`} />
        <ul className="divide-y divide-pale-sage">
          {sponsor.map((s) => (
            <li key={s.sponsor_id} className="py-2">
              <p className="text-sm font-semibold text-pine">{s.nama_perusahaan}</p>
              <p className="text-xs text-hunter">
                {s.bidang_industri ?? "-"} · {s.kontak_email}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
