import clsx from "clsx";

const TONES = {
  neutral: "border-fg/10 bg-fg/5 text-fg-muted",
  brand: "border-brand-500/25 bg-brand-500/10 text-ink-brand",
  success: "border-emerald-500/25 bg-emerald-500/10 text-ink-success",
  warning: "border-amber-500/25 bg-amber-500/10 text-ink-warning",
  danger: "border-rose-500/25 bg-rose-500/10 text-ink-danger",
  info: "border-cyan-500/25 bg-cyan-500/10 text-ink-info",
  violet: "border-violet-500/25 bg-violet-500/10 text-ink-violet",
  orange: "border-orange-500/25 bg-orange-500/10 text-ink-orange",
};

export default function Badge({ tone = "neutral", className, children }) {
  return (
    <span className={clsx("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold", TONES[tone], className)}>
      {children}
    </span>
  );
}
