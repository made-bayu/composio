"use client";

import { useActionState, useState } from "react";
import type { PanitiaState } from "./actions";

type Action = (prev: PanitiaState, formData: FormData) => Promise<PanitiaState>;

function Msg({ state }: { state: PanitiaState }) {
  if (state.error) return <p className="mt-2 text-xs text-danger-text">{state.error}</p>;
  if (state.ok) return <p className="mt-2 text-xs text-mint">{state.ok}</p>;
  return null;
}

/* ---------------------------------------------------------------- verifikasi */

export function VerifikasiButtons({
  action,
  idPembayaran,
  status,
}: {
  action: Action;
  idPembayaran: number;
  status: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  const opsi: { value: string; label: string; cls: string }[] = [
    {
      value: "Lunas",
      label: "Lunas",
      cls: "bg-emerald-action text-white border-emerald-action",
    },
    {
      value: "Ditolak",
      label: "Tolak",
      cls: "bg-danger-bg text-danger-text border-danger-line",
    },
    {
      value: "Pending",
      label: "Tunda",
      cls: "bg-white/[0.06] text-pale-sage/70 border-hunter/60",
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {opsi.map((o) => (
          <form key={o.value} action={formAction}>
            <input type="hidden" name="id_pembayaran" value={idPembayaran} />
            <input type="hidden" name="status" value={o.value} />
            <button
              type="submit"
              disabled={pending || status === o.value}
              className={`rounded-ui border px-2.5 py-1.5 text-xs font-semibold ${o.cls} disabled:opacity-40`}
            >
              {pending ? "…" : o.label}
            </button>
          </form>
        ))}
      </div>
      <Msg state={state} />
    </div>
  );
}

/* --------------------------------------------------------------------- skor */

export function SkorForm({
  action,
  idPendaftaran,
  skor,
}: {
  action: Action;
  idPendaftaran: number;
  skor: string | null;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <div>
      <form action={formAction} className="flex items-center gap-2">
        <input type="hidden" name="id_pendaftaran" value={idPendaftaran} />
        <input
          name="skor"
          type="number"
          min={0}
          max={100}
          step="0.01"
          required
          defaultValue={skor ?? ""}
          placeholder="0–100"
          className="field max-w-28 font-mono-data text-xs"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-ui bg-hunter px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-action disabled:opacity-50"
        >
          {pending ? "…" : skor ? "Ubah" : "Simpan"}
        </button>
      </form>
      <Msg state={state} />
    </div>
  );
}

/* ------------------------------------------------------------------ peserta */

export type PesertaNilai = {
  id_peserta: number;
  nama_peserta: string;
  asal_sekolah: string;
  email: string;
  no_telepon: string;
  username_tlx: string;
};

export function PesertaForm({
  action,
  nilai,
}: {
  action: Action;
  nilai?: PesertaNilai;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {nilai ? <input type="hidden" name="id_peserta" value={nilai.id_peserta} /> : null}
      <input
        name="nama_peserta"
        placeholder="Nama lengkap"
        required
        defaultValue={nilai?.nama_peserta}
        className="field"
      />
      <input
        name="asal_sekolah"
        placeholder="Asal sekolah"
        required
        defaultValue={nilai?.asal_sekolah}
        className="field"
      />
      <input
        name="email"
        type="email"
        placeholder="email@example.com"
        required
        defaultValue={nilai?.email}
        className="field font-mono-data"
      />
      <input
        name="no_telepon"
        placeholder="0812xxxxxxxx"
        required
        defaultValue={nilai?.no_telepon}
        className="field font-mono-data"
      />
      <input
        name="username_tlx"
        placeholder="username TLX (tlx.toki.id)"
        required
        defaultValue={nilai?.username_tlx}
        className="field font-mono-data"
      />
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-ui bg-emerald-action px-4 py-2 text-sm font-semibold text-white hover:bg-mint disabled:opacity-50"
        >
          {pending ? "Menyimpan…" : nilai ? "Simpan perubahan" : "Tambah peserta + akun"}
        </button>
        <Msg state={state} />
      </div>
    </form>
  );
}

/* --------------------------------------------------------------------- tahap */

export type TahapNilai = {
  id_tahap: number;
  nama_tahap: string;
  mode_pelaksanaan: "Online" | "Offline";
  biaya_pendaftaran: string;
  kuota_lolos: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
};

export function TahapForm({ action, nilai }: { action: Action; nilai?: TahapNilai }) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {nilai ? <input type="hidden" name="id_tahap" value={nilai.id_tahap} /> : null}
      <input
        name="nama_tahap"
        placeholder="Nama tahap"
        required
        defaultValue={nilai?.nama_tahap}
        className="field"
      />
      <select name="mode_pelaksanaan" defaultValue={nilai?.mode_pelaksanaan ?? "Online"} className="field">
        <option value="Online">Online</option>
        <option value="Offline">Offline</option>
      </select>
      <input
        name="biaya_pendaftaran"
        type="number"
        min={0}
        step="0.01"
        required
        placeholder="Biaya pendaftaran"
        defaultValue={nilai?.biaya_pendaftaran}
        className="field font-mono-data"
      />
      <input
        name="kuota_lolos"
        type="number"
        min={0}
        required
        placeholder="Kuota lolos"
        defaultValue={nilai?.kuota_lolos}
        className="field font-mono-data"
      />
      <input
        name="tanggal_mulai"
        type="date"
        required
        defaultValue={nilai?.tanggal_mulai?.slice(0, 10)}
        className="field font-mono-data"
      />
      <input
        name="tanggal_selesai"
        type="date"
        required
        defaultValue={nilai?.tanggal_selesai?.slice(0, 10)}
        className="field font-mono-data"
      />
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-ui bg-emerald-action px-4 py-2 text-sm font-semibold text-white hover:bg-mint disabled:opacity-50"
        >
          {pending ? "Menyimpan…" : nilai ? "Simpan perubahan" : "Tambah tahap"}
        </button>
        <Msg state={state} />
      </div>
    </form>
  );
}

/* -------------------------------------------------------------- tombol hapus */

export function HapusButton({
  action,
  name,
  value,
  label = "Hapus",
}: {
  action: Action;
  name: string;
  value: number;
  label?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [yakin, setYakin] = useState(false);

  return (
    <div>
      {yakin ? (
        <form action={formAction} className="flex items-center gap-1.5">
          <input type="hidden" name={name} value={value} />
          <button
            type="submit"
            disabled={pending}
            className="rounded-ui border border-danger-line bg-danger-bg px-2.5 py-1 text-xs font-semibold text-danger-text disabled:opacity-50"
          >
            {pending ? "…" : "Ya, hapus"}
          </button>
          <button
            type="button"
            onClick={() => setYakin(false)}
            className="rounded-ui border border-hunter/60 px-2.5 py-1 text-xs font-semibold text-pale-sage/70"
          >
            Batal
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setYakin(true)}
          className="rounded-ui border border-hunter/60 px-2.5 py-1 text-xs font-semibold text-pale-sage/70 hover:bg-white/5 hover:text-white"
        >
          {label}
        </button>
      )}
      <Msg state={state} />
    </div>
  );
}
