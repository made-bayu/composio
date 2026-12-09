"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { rupiah } from "@/lib/format";
import { WindowFrame } from "@/components/window-frame";

export type SlideCabang = {
  cabang_id: number;
  nama_cabang: string;
  kategori: string;
  tag: "Soal" | "Proyek";
  teks: string;
  biaya_daftar: string;
  min_anggota: number;
  maks_anggota: number;
  kuota_tim: number;
  terdaftar: number;
  batas_daftar: string;
  gambar: string;
};

const INTERVAL_MS = 6500;

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** Deterministic date label so server and client markup always match. */
function tanggalSingkat(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  const bulan = BULAN[Number(m) - 1];
  if (!y || !bulan || !d) return iso;
  return `${Number(d)} ${bulan} ${y}`;
}

function Chevron({ arah }: { arah: "kiri" | "kanan" }) {
  return (
    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" aria-hidden>
      <path
        d={arah === "kiri" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeroCarousel({ items }: { items: SlideCabang[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const startX = useRef<number | null>(null);
  const count = items.length;

  const go = (n: number) => {
    if (count === 0) return;
    setIndex(((n % count) + count) % count);
  };

  useEffect(() => {
    if (paused || count <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, count]);

  if (count === 0) {
    return (
      <WindowFrame title="composio — cabang lomba">
        <div className="p-8 text-sm text-pale-sage/70">
          Belum ada cabang lomba yang dibuka.
        </div>
      </WindowFrame>
    );
  }

  return (
    <WindowFrame title="composio — cabang lomba">
      <div
        className="overflow-hidden"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
        }}
        onTouchStart={(e) => {
          startX.current = e.touches[0]?.clientX ?? null;
          setPaused(true);
        }}
        onTouchEnd={(e) => {
          const from = startX.current;
          startX.current = null;
          setPaused(false);
          if (from === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? from) - from;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div
          className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {items.map((c, i) => {
            const persen = Math.min(
              100,
              Math.round((c.terdaftar / Math.max(1, c.kuota_tim)) * 100),
            );
            return (
              <div
                key={c.cabang_id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} dari ${count}: ${c.nama_cabang}`}
                aria-hidden={i !== index}
                className="flex w-full shrink-0 flex-col md:flex-row"
              >
                <div className="flex w-full flex-col p-6 sm:p-8 max-md:min-h-0 max-md:flex-1 md:w-[44%] md:min-h-[360px] xl:min-h-[420px]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${
                        c.tag === "Soal"
                          ? "border-mint/30 bg-mint/10 text-mint"
                          : "border-pale-sage/25 bg-pale-sage/10 text-pale-sage"
                      }`}
                    >
                      {c.tag}
                    </span>
                    <span className="font-mono-data text-[11px] uppercase tracking-wide text-soft-mint/70">
                      {c.terdaftar} tim terdaftar
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-3xl font-bold leading-[1.05] text-white sm:text-4xl">
                    {c.nama_cabang}
                  </h3>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-pale-sage/80">
                    {c.teks}
                  </p>

                  <div className="mt-6">
                    <div className="flex items-center gap-2 text-xs text-soft-mint/80">
                      <span>Kuota tim</span>
                      <span className="font-mono-data text-pale-sage">
                        {c.terdaftar} / {c.kuota_tim}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-mint transition-[width] duration-500 motion-reduce:transition-none"
                        style={{ width: `${persen}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-8">
                    <div className="space-y-0.5 text-xs text-pale-sage/60">
                      <p className="font-mono-data text-pale-sage/90">
                        {rupiah(c.biaya_daftar)} / tim
                      </p>
                      <p>
                        {c.min_anggota}–{c.maks_anggota} anggota · tutup{" "}
                        {tanggalSingkat(c.batas_daftar)}
                      </p>
                    </div>
                    <Link
                      href="/katalog"
                      tabIndex={i === index ? 0 : -1}
                      className="inline-flex h-8 shrink-0 items-center rounded-[6px] border border-mint/30 bg-mint/10 px-3 text-[11px] font-semibold text-mint hover:bg-mint/20"
                    >
                      Lihat cabang →
                    </Link>
                  </div>
                </div>

                <div className="relative w-full overflow-hidden border-t border-hunter/50 max-md:h-[260px] max-md:shrink-0 md:min-h-[360px] md:w-[56%] md:border-l md:border-t-0 xl:min-h-[420px]">
                  {c.gambar ? (
                    <>
                      <Image
                        src={c.gambar}
                        alt=""
                        fill
                        sizes="(min-width: 1280px) 690px, (min-width: 768px) 56vw, 100vw"
                        priority={i === 0}
                        className="object-cover object-center brightness-105 md:object-right"
                      />
                      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,35,27,0.55)_0%,rgba(11,35,27,0.12)_9%,rgba(11,35,27,0)_24%)]" />
                    </>
                  ) : (
                    <div className="grid h-full place-items-center text-xs text-pale-sage/40">
                      ilustrasi menyusul
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-hunter/50 bg-chrome/60 px-3 py-2">
        <div className="flex items-center gap-1.5">
          {items.map((c, i) => (
            <button
              key={c.cabang_id}
              type="button"
              onClick={() => go(i)}
              aria-label={`Tampilkan ${c.nama_cabang}`}
              aria-current={i === index}
              className={`h-1.5 rounded-full transition-all motion-reduce:transition-none ${
                i === index ? "w-5 bg-mint" : "w-1.5 bg-white/20 hover:bg-white/40"
              }`}
            />
          ))}
        </div>
        <span className="ml-2 text-[11px] text-pale-sage/45">{count} cabang</span>
        <span className="ml-auto font-mono-data text-[11px] text-pale-sage/45">
          {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
        </span>
        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-label="Cabang sebelumnya"
          className="grid h-6 w-6 place-items-center rounded-[4px] border border-hunter/60 text-pale-sage/60 hover:bg-white/5 hover:text-mist"
        >
          <Chevron arah="kiri" />
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-label="Cabang berikutnya"
          className="grid h-6 w-6 place-items-center rounded-[4px] border border-hunter/60 text-pale-sage/60 hover:bg-white/5 hover:text-mist"
        >
          <Chevron arah="kanan" />
        </button>
      </div>
    </WindowFrame>
  );
}
