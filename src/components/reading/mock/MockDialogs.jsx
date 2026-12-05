export function MockRepeatDialog({ dialogRef, unusedCount, variantCount, onChooseAnother, onRepeat }) {
  return (
    <main className="mock-experience fixed inset-0 z-[110] grid place-items-center bg-black/80 p-4 text-fg">
      <section ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="mock-repeat-title" className="w-full max-w-lg rounded-2xl border border-fg/10 bg-surface p-6">
        <h1 id="mock-repeat-title" className="font-display text-2xl font-extrabold tracking-tight text-fg">You have attempted this mock before</h1>
        <p className="mt-3 text-sm leading-6 text-fg-muted">
          {unusedCount > 0
            ? "You have already completed this version. Choose a different mock or repeat this one."
            : `You have completed all ${variantCount} available versions. You can repeat this one.`}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          {unusedCount > 0 && (
            <button type="button" onClick={onChooseAnother} className="min-h-11 rounded-lg border border-fg/20 px-4 text-sm text-fg">
              Give me a new mock
            </button>
          )}
          <button type="button" onClick={onRepeat} className="min-h-11 rounded-lg bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-600">
            Repeat this mock
          </button>
        </div>
      </section>
    </main>
  );
}

export function MockConsentDialog({ dialogRef, onDecline, onAccept }) {
  return (
    <div className="fixed inset-0 z-[110] grid place-items-center bg-black/80 p-4">
      <section ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="mock-consent-title" className="w-full max-w-lg rounded-2xl border border-fg/10 bg-surface p-6">
        <h2 id="mock-consent-title" className="text-2xl font-bold text-fg">Before you start</h2>
        <p className="mt-3 text-fg">The 60-minute timer cannot be paused. You may leave the tab, but the timer keeps running.</p>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-fg-muted">
          <li>· You can stay in a normal browser window, or use the full screen button at the top of the test.</li>
          <li>· Switching tabs does not submit your attempt. Submit manually when you are finished, or the timer submits when it reaches zero.</li>
          <li>· Your answers are saved as a draft. Refreshing or reopening the mock resumes it while time remains.</li>
        </ul>
        <p className="mt-4 text-sm font-semibold text-ink-warning">If you choose “I do not agree”, you cannot start or resume this mock.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onDecline} className="min-h-11 rounded-lg border border-fg/20 px-4 text-sm text-fg">
            I do not agree
          </button>
          <button type="button" onClick={onAccept} className="min-h-11 rounded-lg bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-600">
            I understand and start
          </button>
        </div>
      </section>
    </div>
  );
}
