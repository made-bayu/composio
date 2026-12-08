import type { ReactNode } from "react";

function Glyph({ kind }: { kind: "min" | "max" | "close" }) {
  if (kind === "min") {
    return (
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
        <path d="M2 5.5h6" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }
  if (kind === "max") {
    return (
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
        <rect x="2.2" y="2.2" width="5.6" height="5.6" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
      <path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/**
 * Dark "application window" used across the Beranda.
 * The minimise / maximise / close glyphs are decorative only — no handlers.
 */
export function WindowFrame({
  title,
  children,
  className = "",
  bodyClassName = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      aria-label={title}
      className={`overflow-hidden rounded-lg border border-hunter/60 bg-panel shadow-[0_30px_90px_-45px_rgba(0,0,0,0.95)] ${className}`}
    >
      <div className="flex h-9 items-center gap-2.5 border-b border-hunter/50 bg-chrome pl-3">
        <span className="grid grid-cols-2 gap-[2px]" aria-hidden>
          <span className="h-1.5 w-1.5 rounded-[1px] bg-mint/80" />
          <span className="h-1.5 w-1.5 rounded-[1px] bg-mint/45" />
          <span className="h-1.5 w-1.5 rounded-[1px] bg-mint/45" />
          <span className="h-1.5 w-1.5 rounded-[1px] bg-mint/25" />
        </span>
        <span className="truncate font-mono-data text-[11px] tracking-wide text-pale-sage/60">
          {title}
        </span>
        <span className="ml-auto flex h-full items-stretch" aria-hidden>
          <span className="grid w-9 place-items-center text-pale-sage/40 hover:bg-white/5">
            <Glyph kind="min" />
          </span>
          <span className="grid w-9 place-items-center text-pale-sage/40 hover:bg-white/5">
            <Glyph kind="max" />
          </span>
          <span className="grid w-9 place-items-center text-pale-sage/40 hover:bg-[#c42b1c] hover:text-white">
            <Glyph kind="close" />
          </span>
        </span>
      </div>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
