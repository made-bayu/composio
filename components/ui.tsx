import type { ReactNode } from "react";

const SHELL_WIDTH = {
  sm: "max-w-2xl",
  md: "max-w-3xl",
  lg: "max-w-5xl",
  xl: "max-w-7xl",
} as const;

/** Dark page backdrop with the tiled grid used on the Beranda. */
export function PageShell({
  children,
  size = "xl",
  className = "",
}: {
  children: ReactNode;
  size?: keyof typeof SHELL_WIDTH;
  className?: string;
}) {
  return (
    <div className={`relative min-h-[70vh] bg-pine text-mist ${className}`}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-grid-tiles opacity-60"
      />
      <div
        className={`relative mx-auto ${SHELL_WIDTH[size]} px-4 py-10 sm:px-6`}
      >
        {children}
      </div>
    </div>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-ui border border-hunter/40 bg-white/[0.02] ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
      <div>
        <h2 className="font-display text-xl font-bold text-white">{title}</h2>
        {subtitle ? (
          <p className="text-sm text-pale-sage/60 mt-1">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="p-8 text-center text-sm text-pale-sage/50 border border-dashed border-hunter/50 rounded-ui bg-white/[0.02]">
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
}) {
  const tones: Record<string, string> = {
    neutral:
      "bg-white/[0.06] text-pale-sage/80 border-hunter/60",
    success: "bg-ok-bg text-ok-text border-ok-line",
    warning: "bg-warn-bg text-warn-text border-warn-line",
    danger: "bg-danger-bg text-danger-text border-danger-line",
    info: "bg-white/[0.04] text-soft-mint border-hunter/50",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold border ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-ui border border-hunter/40 bg-white/[0.02] p-4">
      <div className="text-xs text-pale-sage/50">{label}</div>
      <div className="font-display text-2xl font-bold text-white mt-1 font-mono-data">
        {value}
      </div>
      {hint ? <div className="text-xs text-pale-sage/40 mt-1">{hint}</div> : null}
    </div>
  );
}
