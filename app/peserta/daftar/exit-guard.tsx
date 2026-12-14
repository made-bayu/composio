"use client";

import Link from "next/link";
import { useState } from "react";

/**
 * Exit control for the registration page.
 *
 * Asks for confirmation before leaving only when the participant has not
 * registered for anything yet — that is the one case where a stray tap loses
 * their place. Once at least one stage is registered the page is just a status
 * board, so the link navigates immediately and no misleading "you have not
 * picked a stage" prompt appears.
 */
export function KembaliKeDasbor({
  href = "/peserta",
  sudahDaftar = false,
}: {
  href?: string;
  sudahDaftar?: boolean;
}) {
  const [konfirmasi, setKonfirmasi] = useState(false);

  if (sudahDaftar) {
    return (
      <Link
        href={href}
        className="inline-flex h-10 items-center gap-2 rounded-ui border border-mint/40 bg-mint/10 px-4 text-sm font-semibold text-mint hover:bg-mint/20"
      >
        ← Kembali ke dasbor
      </Link>
    );
  }

  if (!konfirmasi) {
    return (
      <button
        type="button"
        onClick={() => setKonfirmasi(true)}
        className="inline-flex h-10 items-center gap-2 rounded-ui border border-hunter/60 bg-white/[0.04] px-4 text-sm font-semibold text-mist hover:bg-white/[0.08]"
      >
        ← Kembali ke dasbor
      </button>
    );
  }

  return (
    <div className="rounded-ui border border-warn-line bg-warn-bg px-3 py-2">
      <p className="text-xs text-warn-text">
        Kamu belum memilih tahap. Yakin kembali ke dasbor?
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Link
          href={href}
          className="rounded-ui border border-danger-line bg-danger-bg px-2.5 py-1 text-xs font-semibold text-danger-text"
        >
          Ya, keluar
        </Link>
        <button
          type="button"
          onClick={() => setKonfirmasi(false)}
          className="rounded-ui border border-hunter/60 px-2.5 py-1 text-xs font-semibold text-pale-sage/70 hover:bg-white/5 hover:text-white"
        >
          Batal, lanjut daftar
        </button>
      </div>
    </div>
  );
}
