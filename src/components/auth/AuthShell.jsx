import { BookOpen, CloudUpload, PenLine } from "lucide-react";

const BENEFITS = [
  { icon: CloudUpload, title: "Progress on every device", body: "Your reading results and review queue are saved to your account." },
  { icon: PenLine, title: "AI writing feedback", body: "Estimated bands on the four criteria, with corrections and a Band 8+ rewrite." },
  { icon: BookOpen, title: "Still completely free", body: "No payment and no trial. An account only unlocks saving and AI features." },
];

export default function AuthShell({ title, subtitle, children }) {
  return (
    <main className="relative overflow-hidden">
      <div className="bg-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:px-8">
        <section className="hidden lg:block" aria-label="Why create an account">
          <p className="eyebrow">Mukh4mmadov IELTS</p>
          <h2 className="mt-3 font-display text-4xl font-extrabold leading-tight tracking-tight text-fg">
            Keep every practice session, <span className="gradient-text">on every device</span>.
          </h2>
          <ul className="mt-10 space-y-6">
            {BENEFITS.map(({ icon: Icon, title, body }, index) => (
              <li key={title} className="flex animate-slide-up gap-4" style={{ animationDelay: `${120 + index * 80}ms` }}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/10 text-ink-brand">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold text-fg">{title}</span>
                  <span className="mt-0.5 block text-sm leading-6 text-fg-subtle">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="w-full animate-slide-up">
          <div className="rounded-3xl border border-fg/10 bg-surface p-6 shadow-lift sm:p-8">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-fg">{title}</h1>
            {subtitle && <p className="mt-2 text-sm leading-6 text-fg-muted">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </main>
  );
}

export function GoogleButton({ onClick, disabled, loading }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-fg/15 bg-surface px-4 font-semibold text-fg shadow-card transition hover:-translate-y-px hover:border-fg/25 hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-50"
    >
      {loading ? (
        <>
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-fg/20 border-t-brand-500" aria-hidden="true" />
          Redirecting to Google…
        </>
      ) : (
        <>
          <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
          </svg>
          Continue with Google
        </>
      )}
    </button>
  );
}

export function AuthError({ message }) {
  if (!message) return null;
  return (
    <div role="alert" aria-live="polite" className="mb-5 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-sm text-ink-danger">
      {message}
    </div>
  );
}
