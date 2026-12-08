"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { rupiah } from "@/lib/format";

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
    <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" aria-hidden>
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
      <div className="rounded-ui border border-hunter bg-forest p-5 text-sm text-pale-sage">
        Belum ada cabang lomba yang dibuka.
      </div>
    );
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Cabang lomba"
      className="relative rounded-ui border border-hunter bg-forest overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-5 pt-4 pb-12 bg-gradient-to-b from-pine via-pine/70 to-transparent pointer-events-none">
        <span className="text-[11px] uppercase tracking-wide text-soft-mint">Cabang lomba</span>
        <div className="flex items-center gap-2 pointer-events-auto">
          <span className="font-mono-data text-[11px] text-pale-sage/70">
            {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Cabang sebelumnya"
            className="grid place-items-center w-7 h-7 rounded-[6px] border border-hunter/80 bg-pine/50 backdrop-blur-sm text-pale-sage hover:bg-pine hover:text-mist focus-visible:outline focus-visible:outline-2 focus-visible:outline-mint"
          >
            <Chevron arah="kiri" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Cabang berikutnya"
            className="grid place-items-center w-7 h-7 rounded-[6px] border border-hunter/80 bg-pine/50 backdrop-blur-sm text-pale-sage hover:bg-pine hover:text-mist focus-visible:outline focus-visible:outline-2 focus-visible:outline-mint"
          >
            <Chevron arah="kanan" />
          </button>
        </div>
      </div>

      <div
        className="overflow-hidden"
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
                className="relative w-full shrink-0 px-5 pt-16 pb-14 flex flex-col"
              >
                {c.gambar ? (
                  <>
                    <Image
                      src={c.gambar}
                      alt=""
                      fill
                      sizes="(min-width: 1280px) 600px, (min-width: 1024px) 470px, 100vw"
                      priority={i === 0}
                      className="object-cover object-right brightness-[1.25] saturate-110"
                    />
                    <div className="absolute inset-0 bg-[linear-gradient(90deg,#081c15_0%,rgba(8,28,21,0.97)_34%,rgba(8,28,21,0.72)_58%,rgba(8,28,21,0.28)_82%,rgba(8,28,21,0)_100%)]" />
                  </>
                ) : null}

                <div className="relative z-10 flex flex-col flex-1 max-w-[78%] sm:max-w-[72%]">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-[4px] border border-hunter bg-pine/60 text-[11px] font-semibold text-pale-sage">
                      {c.tag}
                    </span>
                    <span className="font-mono-data text-[11px] uppercase tracking-wide text-soft-mint">
                      {c.terdaftar} tim terdaftar
                    </span>
                  </div>

                  <h3 className="font-display text-2xl font-bold text-white mt-2 leading-tight">
                    {c.nama_cabang}
                  </h3>
                  <p className="text-sm text-pale-sage mt-2 leading-relaxed [text-shadow:0_1px_3px_rgba(8,28,21,0.85)]">
                    {c.teks}
                  </p>

                  <div className="mt-4">
                    <div className="flex items-center gap-2 text-xs text-soft-mint">
                      <span>Kuota tim</span>
                      <span className="font-mono-data text-pale-sage">
                        {c.terdaftar} / {c.kuota_tim}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-forest overflow-hidden">
                      <div
                        className="h-full bg-mint transition-[width] duration-500 motion-reduce:transition-none"
                        style={{ width: `${persen}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-auto pt-4 flex items-end justify-between gap-3">
                    <div className="text-xs text-pale-sage/90 space-y-0.5">
                      <p className="font-mono-data">{rupiah(c.biaya_daftar)} / tim</p>
                      <p>
                        {c.min_anggota}–{c.maks_anggota} anggota
                        <span className="hidden sm:inline">
                          {" "}· tutup {tanggalSingkat(c.batas_daftar)}
                        </span>
                      </p>
                    </div>
                    <Link
                      href="/katalog"
                      tabIndex={i === index ? 0 : -1}
                      className="shrink-0 inline-flex h-7 items-center rounded-[6px] border border-hunter/70 bg-pine/60 px-2.5 backdrop-blur-sm text-[11px] font-semibold text-mint hover:bg-pine hover:text-pale-sage"
                    >
                      Lihat cabang →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-1.5 px-5 pb-4 pt-10 bg-gradient-to-t from-pine via-pine/70 to-transparent pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {items.map((c, i) => (
            <button
              key={c.cabang_id}
              type="button"
              onClick={() => go(i)}
              aria-label={`Tampilkan ${c.nama_cabang}`}
              aria-current={i === index}
              className={`h-1.5 rounded-full transition-all motion-reduce:transition-none ${
                i === index ? "w-5 bg-mint" : "w-1.5 bg-pale-sage/40 hover:bg-soft-mint"
              }`}
            />
          ))}
        </div>
        <span className="ml-2 text-[11px] text-pale-sage/70">
          {count} cabang · berganti otomatis
        </span>
      </div>
    </section>
  );
}
