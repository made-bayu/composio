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
import { Badge, SectionTitle } from "@/components/ui";
import { WindowFrame } from "@/components/window-frame";

export const dynamic = "force-dynamic";
export const metadata = { title: "Data Master" };

export default async function PanitiaMasterPage() {
  const { departemen, mahasiswa, juri, sponsor } = await getMasterRingkas();

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Data Master"
        subtitle="Tambahkan mahasiswa atau juri untuk membuat akun mereka."
      />

      <WindowFrame title="tambah-mahasiswa" bodyClassName="p-5">
        <SectionTitle title="Tambah Mahasiswa" subtitle="Akun otomatis dibuat. Kata sandi awal: composio123." />
        <TambahMahasiswaForm action={tambahMahasiswaAction} departemen={departemen} />
      </WindowFrame>

      <WindowFrame title="tambah-juri" bodyClassName="p-5">
        <SectionTitle title="Tambah Juri" subtitle="Juri masuk menggunakan alamat emailnya." />
        <TambahJuriForm action={tambahJuriAction} />
      </WindowFrame>

      <WindowFrame title="tambah-sponsor" bodyClassName="p-5">
        <SectionTitle title="Tambah Sponsor" />
        <TambahSponsorForm action={tambahSponsorAction} />
      </WindowFrame>

      <WindowFrame title="departemen" bodyClassName="p-5">
        <SectionTitle title="Departemen" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-pale-sage/50 border-b border-hunter/50">
                <th className="py-2">Departemen</th>
                <th className="py-2">Fakultas</th>
                <th className="py-2 text-right">Mahasiswa</th>
              </tr>
            </thead>
            <tbody>
              {departemen.map((d) => (
                <tr key={d.departemen_id} className="border-b border-hunter/30">
                  <td className="py-2 text-mist">{d.nama_departemen}</td>
                  <td className="py-2 text-pale-sage/60">{d.fakultas}</td>
                  <td className="py-2 text-right font-mono-data text-mist">{d.jumlah}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </WindowFrame>

      <WindowFrame title="mahasiswa" bodyClassName="p-5">
        <SectionTitle title={`Mahasiswa (${mahasiswa.length})`} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-pale-sage/50 border-b border-hunter/50">
                <th className="py-2">NRP</th>
                <th className="py-2">Nama</th>
                <th className="py-2">Departemen</th>
                <th className="py-2 text-right">Angkatan</th>
              </tr>
            </thead>
            <tbody>
              {mahasiswa.map((m) => (
                <tr key={m.nrp} className="border-b border-hunter/30">
                  <td className="py-2 font-mono-data text-mist">{m.nrp}</td>
                  <td className="py-2 text-mist">{m.nama_lengkap}</td>
                  <td className="py-2 text-pale-sage/60">{m.departemen}</td>
                  <td className="py-2 text-right font-mono-data text-mist">{m.angkatan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </WindowFrame>

      <WindowFrame title="juri" bodyClassName="p-5">
        <SectionTitle title={`Juri (${juri.length})`} />
        <ul className="divide-y divide-hunter/40">
          {juri.map((j) => (
            <li key={j.juri_id} className="py-2 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-mist">{j.nama_juri}</p>
                <p className="text-xs text-pale-sage/60 font-mono-data">{j.email}</p>
              </div>
              <Badge tone="info">{j.asal}</Badge>
            </li>
          ))}
        </ul>
      </WindowFrame>

      <WindowFrame title="sponsor" bodyClassName="p-5">
        <SectionTitle title={`Sponsor (${sponsor.length})`} />
        <ul className="divide-y divide-hunter/40">
          {sponsor.map((s) => (
            <li key={s.sponsor_id} className="py-2">
              <p className="text-sm font-semibold text-mist">{s.nama_perusahaan}</p>
              <p className="text-xs text-pale-sage/60">
                {s.bidang_industri ?? "-"} · {s.kontak_email}
              </p>
            </li>
          ))}
        </ul>
      </WindowFrame>
    </div>
  );
}
