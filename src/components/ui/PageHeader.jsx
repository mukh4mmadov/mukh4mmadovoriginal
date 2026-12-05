import clsx from "clsx";

export default function PageHeader({ eyebrow, title, description, actions, icon: Icon, className, titleId }) {
  return (
    <header className={clsx("mb-8 flex flex-col gap-5 sm:mb-10 md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0 animate-slide-up">
        {eyebrow && (
          <p className="eyebrow mb-3 flex items-center gap-2">
            {Icon && <Icon size={14} aria-hidden="true" />}
            {eyebrow}
          </p>
        )}
        <h1 id={titleId} className="font-display text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-base leading-7 text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2 animate-fade-in">{actions}</div>}
    </header>
  );
}
