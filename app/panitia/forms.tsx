"use client";

import { useActionState, useEffect, useState } from "react";
import type { PanitiaState } from "./actions";

function Msg({ state }: { state: PanitiaState }) {
  if (state.error) {
    return <p className="text-xs text-terra-text mt-2">{state.error}</p>;
  }
  if (state.ok) {
    return <p className="text-xs text-forest mt-2">{state.ok}</p>;
  }
  return null;
}

export function VerifikasiButtons({
  action,
  pembayaranId,
  status,
}: {
  action: (prev: PanitiaState, formData: FormData) => Promise<PanitiaState>;
  pembayaranId: number;
  status: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {[
          ["terverifikasi", "Verifikasi"],
          ["ditolak", "Tolak"],
          ["menunggu", "Tunda"],
        ].map(([value, label]) => (
          <form key={value} action={formAction}>
            <input type="hidden" name="pembayaran_id" value={pembayaranId} />
            <input type="hidden" name="status" value={value} />
            <button
              type="submit"
              disabled={pending || status === value}
              className={`px-2.5 py-1.5 rounded-ui text-xs font-semibold border ${
                value === "terverifikasi"
                  ? "bg-emerald-action text-white border-emerald-action"
                  : value === "ditolak"
                    ? "bg-terra-bg text-terra-text border-terra-bg"
                    : "bg-crisp text-hunter border-pale-sage"
              } disabled:opacity-40`}
            >
              {label}
            </button>
          </form>
        ))}
      </div>
      <Msg state={state} />
    </div>
  );
}

export function StatusSelect({
  action,
  partisipasiId,
  status,
}: {
  action: (prev: PanitiaState, formData: FormData) => Promise<PanitiaState>;
  partisipasiId: number;
  status: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [value, setValue] = useState(status);

  useEffect(() => {
    setValue(status);
  }, [status]);

  return (
    <div>
      <form action={formAction} className="flex items-center gap-2">
        <input type="hidden" name="partisipasi_id" value={partisipasiId} />
        <select
          name="status"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="rounded-ui border border-pale-sage bg-white px-2 py-1 text-xs"
        >
          <option value="berjalan">berjalan</option>
          <option value="lolos">lolos</option>
          <option value="gugur">gugur</option>
        </select>
        <button
          type="submit"
          disabled={pending}
          className="px-2.5 py-1 rounded-ui bg-forest text-white text-xs font-semibold disabled:opacity-50"
        >
          {pending ? "…" : "Ubah"}
        </button>
      </form>
      <Msg state={state} />
    </div>
  );
}

export function PromosiButton({
  action,
  timId,
  tahapId,
}: {
  action: (prev: PanitiaState, formData: FormData) => Promise<PanitiaState>;
  timId: number;
  tahapId: number;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <div>
      <form action={formAction}>
        <input type="hidden" name="tim_id" value={timId} />
        <input type="hidden" name="tahap_id" value={tahapId} />
        <button
          type="submit"
          disabled={pending}
          className="px-2.5 py-1 rounded-ui border border-pale-sage text-xs font-semibold text-forest hover:bg-mist disabled:opacity-50"
        >
          {pending ? "…" : "Babak berikutnya"}
        </button>
      </form>
      <Msg state={state} />
    </div>
  );
}

export function TambahMahasiswaForm({
  action,
  departemen,
}: {
  action: (prev: PanitiaState, formData: FormData) => Promise<PanitiaState>;
  departemen: { departemen_id: number; nama_departemen: string }[];
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <input name="nrp" placeholder="NRP 10 digit" maxLength={10} required className="rounded-ui border border-pale-sage px-3 py-2 text-sm font-mono-data" />
      <input name="nama_lengkap" placeholder="Nama lengkap" required className="rounded-ui border border-pale-sage px-3 py-2 text-sm" />
      <input name="email" type="email" placeholder="email@example.com" required className="rounded-ui border border-pale-sage px-3 py-2 text-sm" />
      <input name="no_hp" placeholder="Nomor HP" className="rounded-ui border border-pale-sage px-3 py-2 text-sm" />
      <select name="departemen_id" required className="rounded-ui border border-pale-sage px-3 py-2 text-sm">
        <option value="">Departemen</option>
        {departemen.map((d) => (
          <option key={d.departemen_id} value={d.departemen_id}>
            {d.nama_departemen}
          </option>
        ))}
      </select>
      <input name="angkatan" type="number" min={2015} defaultValue={2024} className="rounded-ui border border-pale-sage px-3 py-2 text-sm font-mono-data" />
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="px-4 py-2 rounded-ui bg-emerald-action text-white text-sm font-semibold disabled:opacity-50">
          {pending ? "Menyimpan…" : "Tambah mahasiswa + akun"}
        </button>
        <Msg state={state} />
      </div>
    </form>
  );
}

export function TambahJuriForm({
  action,
}: {
  action: (prev: PanitiaState, formData: FormData) => Promise<PanitiaState>;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <input name="nama_juri" placeholder="Nama juri" required className="rounded-ui border border-pale-sage px-3 py-2 text-sm" />
      <input name="email" type="email" placeholder="email@example.com" required className="rounded-ui border border-pale-sage px-3 py-2 text-sm" />
      <select name="asal" className="rounded-ui border border-pale-sage px-3 py-2 text-sm">
        <option value="dosen">Dosen</option>
        <option value="alumni">Alumni</option>
        <option value="industri">Industri</option>
      </select>
      <input name="keahlian" placeholder="Keahlian" className="rounded-ui border border-pale-sage px-3 py-2 text-sm" />
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="px-4 py-2 rounded-ui bg-emerald-action text-white text-sm font-semibold disabled:opacity-50">
          {pending ? "Menyimpan…" : "Tambah juri + akun"}
        </button>
        <Msg state={state} />
      </div>
    </form>
  );
}

export function TambahSponsorForm({
  action,
}: {
  action: (prev: PanitiaState, formData: FormData) => Promise<PanitiaState>;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <input name="nama_perusahaan" placeholder="Nama perusahaan" required className="rounded-ui border border-pale-sage px-3 py-2 text-sm" />
      <input name="bidang_industri" placeholder="Bidang industri" className="rounded-ui border border-pale-sage px-3 py-2 text-sm" />
      <input name="kontak_email" type="email" placeholder="email@example.com" required className="rounded-ui border border-pale-sage px-3 py-2 text-sm sm:col-span-2" />
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="px-4 py-2 rounded-ui bg-emerald-action text-white text-sm font-semibold disabled:opacity-50">
          {pending ? "Menyimpan…" : "Tambah sponsor"}
        </button>
        <Msg state={state} />
      </div>
    </form>
  );
}
