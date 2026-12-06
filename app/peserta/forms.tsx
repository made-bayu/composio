"use client";

import { useActionState, useState } from "react";
import type { FormState } from "./actions";

export function DaftarTimForm({
  action,
  cabang,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  cabang: { cabang_id: number; nama_cabang: string; min_anggota: number; maks_anggota: number; sisa_kuota: number }[];
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [members, setMembers] = useState<string[]>([""]);

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="cabang_id" className="block text-sm font-semibold text-pine">
          Cabang lomba
        </label>
        <select
          id="cabang_id"
          name="cabang_id"
          required
          className="mt-1 w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm"
        >
          <option value="">Pilih cabang</option>
          {cabang.map((c) => (
            <option key={c.cabang_id} value={c.cabang_id} disabled={c.sisa_kuota <= 0}>
              {c.nama_cabang} ({c.min_anggota}–{c.maks_anggota} anggota, sisa {c.sisa_kuota})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="nama_tim" className="block text-sm font-semibold text-pine">
          Nama tim
        </label>
        <input
          id="nama_tim"
          name="nama_tim"
          required
          minLength={3}
          className="mt-1 w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm"
          placeholder="Contoh: Pohon Biner"
        />
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-pine">
          NIM anggota (termasuk Anda sebagai ketua)
        </legend>
        <p className="text-xs text-hunter mt-1">
          Ketua otomatis tercatat. Tambahkan NIM anggota lain.
        </p>
        <div className="space-y-2 mt-2">
          {members.map((value, index) => (
            <input
              key={index}
              name="anggota"
              value={value}
              onChange={(e) => {
                const next = [...members];
                next[index] = e.target.value;
                setMembers(next);
              }}
              className="w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm font-mono-data"
              placeholder="2210000002"
              maxLength={10}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setMembers([...members, ""])}
          className="mt-2 text-xs font-semibold text-emerald-action"
        >
          + Tambah anggota
        </button>
      </fieldset>

      {state.error ? (
        <p className="text-sm text-terra-text bg-terra-bg border border-terra-bg rounded-ui px-3 py-2">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-ui bg-emerald-action hover:bg-mint disabled:opacity-60 text-white font-semibold text-sm py-2.5"
      >
        {pending ? "Menyimpan…" : "Daftarkan Tim"}
      </button>
    </form>
  );
}

export function PembayaranForm({
  action,
  timId,
  jumlah,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  timId: number;
  jumlah: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="tim_id" value={timId} />
      <div>
        <label htmlFor="jumlah" className="block text-sm font-semibold text-pine">
          Nominal
        </label>
        <input
          id="jumlah"
          name="jumlah"
          type="number"
          min={1}
          defaultValue={jumlah}
          required
          className="mt-1 w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm font-mono-data"
        />
      </div>
      <div>
        <label htmlFor="metode" className="block text-sm font-semibold text-pine">
          Metode
        </label>
        <select
          id="metode"
          name="metode"
          className="mt-1 w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm"
        >
          <option value="transfer">Transfer</option>
          <option value="va">Virtual Account</option>
          <option value="e-wallet">E-Wallet</option>
        </select>
      </div>
      <div>
        <label htmlFor="bukti_url" className="block text-sm font-semibold text-pine">
          Tautan bukti
        </label>
        <input
          id="bukti_url"
          name="bukti_url"
          type="url"
          required
          className="mt-1 w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm font-mono-data"
          placeholder="https://contoh.com/bukti.png"
        />
      </div>

      {state.error ? (
        <p className="text-sm text-terra-text bg-terra-bg border border-terra-bg rounded-ui px-3 py-2">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="text-sm text-forest bg-mist border border-mint rounded-ui px-3 py-2">
          Bukti terkirim. Menunggu verifikasi panitia.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-ui bg-emerald-action hover:bg-mint disabled:opacity-60 text-white font-semibold text-sm py-2.5"
      >
        {pending ? "Mengirim…" : "Kirim Bukti"}
      </button>
    </form>
  );
}

export function SubmisiForm({
  action,
  partisipasiId,
  bahasa,
  isProyek,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  partisipasiId: number;
  bahasa: { bahasa_id: number; nama_bahasa: string; versi: string }[];
  isProyek: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="partisipasi_id" value={partisipasiId} />
      <div>
        <label htmlFor="bahasa_id" className="block text-sm font-semibold text-pine">
          Bahasa
        </label>
        <select
          id="bahasa_id"
          name="bahasa_id"
          required
          className="mt-1 w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm"
        >
          <option value="">Pilih bahasa</option>
          {bahasa.map((b) => (
            <option key={b.bahasa_id} value={b.bahasa_id}>
              {b.nama_bahasa} {b.versi}
            </option>
          ))}
        </select>
      </div>

      {isProyek ? (
        <div>
          <label htmlFor="repo_url" className="block text-sm font-semibold text-pine">
            Tautan repositori
          </label>
          <input
            id="repo_url"
            name="repo_url"
            type="url"
            required
            className="mt-1 w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm font-mono-data"
            placeholder="https://github.com/tim/proyek"
          />
        </div>
      ) : (
        <div>
          <label htmlFor="kode_soal" className="block text-sm font-semibold text-pine">
            Kode soal
          </label>
          <input
            id="kode_soal"
            name="kode_soal"
            required
            className="mt-1 w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm font-mono-data uppercase"
            placeholder="A"
          />
        </div>
      )}

      {state.error ? (
        <p className="text-sm text-terra-text bg-terra-bg border border-terra-bg rounded-ui px-3 py-2">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="text-sm text-forest bg-mist border border-mint rounded-ui px-3 py-2">
          Submisi tercatat.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-ui bg-emerald-action hover:bg-mint disabled:opacity-60 text-white font-semibold text-sm py-2.5"
      >
        {pending ? "Mengirim…" : "Kirim Submisi"}
      </button>
    </form>
  );
}
