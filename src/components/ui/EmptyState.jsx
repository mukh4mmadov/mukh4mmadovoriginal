import clsx from "clsx";

export default function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={clsx("flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-fg/15 bg-fg/[0.02] px-6 py-12 text-center", className)}>
      {Icon && (
        <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-brand-500/10 text-ink-brand">
          <Icon size={22} aria-hidden="true" />
        </span>
      )}
      <h2 className="font-display text-lg font-bold text-fg">{title}</h2>
      {description && <p className="mt-2 max-w-md text-sm leading-6 text-fg-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
