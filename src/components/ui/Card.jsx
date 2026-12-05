import Link from "next/link";
import clsx from "clsx";

export default function Card({ as: Component = "div", href, interactive = false, className, children, ...rest }) {
  const classes = clsx(
    "rounded-[var(--radius-card)] border border-fg/10 bg-surface p-5 shadow-card",
    (interactive || href) && "group transition duration-300 hover:-translate-y-0.5 hover:border-fg/20 hover:shadow-lift",
    className,
  );
  if (href) {
    return (
      <Link href={href} className={classes} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <Component className={classes} {...rest}>
      {children}
    </Component>
  );
}

const INK = {
  brand: "text-ink-brand",
  success: "text-ink-success",
  warning: "text-ink-warning",
  danger: "text-ink-danger",
  info: "text-ink-info",
  violet: "text-ink-violet",
  orange: "text-ink-orange",
};

export function StatTile({ label, value, hint, icon: Icon, tone = "brand", className }) {
  return (
    <div className={clsx("rounded-2xl border border-fg/10 bg-surface p-4 shadow-card", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-fg-subtle">{label}</p>
        {Icon && <Icon size={16} className={INK[tone]} aria-hidden="true" />}
      </div>
      <p className="mt-2 font-display text-2xl font-bold tabular text-fg">{value}</p>
      {hint && <p className="mt-1 text-xs text-fg-subtle">{hint}</p>}
    </div>
  );
}
