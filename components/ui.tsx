import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-white border border-pale-sage rounded-ui ${className}`}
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
        <h2 className="font-display text-xl font-bold text-pine">{title}</h2>
        {subtitle ? (
          <p className="text-sm text-hunter mt-1">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="p-8 text-center text-sm text-hunter border border-dashed border-pale-sage rounded-ui bg-crisp">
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
    neutral: "bg-mist text-forest border-pale-sage",
    success: "bg-mist text-forest border-mint",
    warning: "bg-amber-bg text-amber-text border-amber-bg",
    danger: "bg-terra-bg text-terra-text border-terra-bg",
    info: "bg-crisp text-hunter border-pale-sage",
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
    <div className="bg-white border border-pale-sage rounded-ui p-4">
      <div className="text-xs text-hunter">{label}</div>
      <div className="font-display text-2xl font-bold text-pine mt-1 font-mono-data">
        {value}
      </div>
      {hint ? <div className="text-xs text-hunter mt-1">{hint}</div> : null}
    </div>
  );
}
