import clsx from "clsx";

const FILLS = {
  brand: "from-brand-500 to-brand-400",
  success: "from-emerald-500 to-emerald-400",
  warning: "from-amber-500 to-amber-400",
  danger: "from-rose-500 to-rose-400",
  accent: "from-brand-500 to-accent-500",
};

export default function Progress({ value = 0, max = 100, tone = "brand", label, className }) {
  const percent = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      className={clsx("h-2 overflow-hidden rounded-full bg-fg/10", className)}
    >
      <div
        className={clsx("h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ease-out", FILLS[tone])}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
