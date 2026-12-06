"use client";

import { useActionState, useState } from "react";
import type { SkorState } from "./actions";

export function SkorForm({
  action,
  partisipasiId,
  skor,
  catatan,
}: {
  action: (prev: SkorState, formData: FormData) => Promise<SkorState>;
  partisipasiId: number;
  skor: string | null;
  catatan: string | null;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [value, setValue] = useState(skor ?? "");

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="partisipasi_id" value={partisipasiId} />

      <div className="flex items-center gap-3">
        <label htmlFor={`skor-${partisipasiId}`} className="text-xs font-semibold text-hunter">
          Skor
        </label>
        <input
          id={`skor-${partisipasiId}`}
          name="skor"
          type="number"
          min={0}
          max={100}
          step="0.01"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          required
          className="w-24 rounded-ui border border-pale-sage bg-white px-3 py-1.5 text-sm font-mono-data"
        />
        <span className="text-xs text-hunter">0–100</span>
      </div>

      <textarea
        name="catatan"
        rows={2}
        defaultValue={catatan ?? ""}
        placeholder="Catatan penilaian (opsional)"
        className="w-full rounded-ui border border-pale-sage bg-white px-3 py-2 text-sm"
      />

      {state.error ? (
        <p className="text-xs text-terra-text">{state.error}</p>
      ) : null}
      {state.ok ? <p className="text-xs text-forest">Skor tersimpan.</p> : null}

      <button
        type="submit"
        disabled={pending}
        className="px-4 py-2 rounded-ui bg-emerald-action hover:bg-mint disabled:opacity-60 text-white text-sm font-semibold"
      >
        {pending ? "Menyimpan…" : "Simpan Skor"}
      </button>
    </form>
  );
}
