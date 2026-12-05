"use client";

import { hasUsedFullMockVariant } from "@/lib/reading/mock-test";

export default function FullMockPicker({ variants, selectedVariantId, history, onSelect }) {
  return (
    <section aria-labelledby="full-mock-picker-title" className="mt-4">
      <div className="mb-3">
        <h2 id="full-mock-picker-title" className="sr-only">Choose a mock</h2>
        <p className="text-sm text-fg-muted">Pick any numbered 40-question test. Completed mocks stay marked here.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {variants.map((variant, index) => {
          const mockNumber = index + 1;
          const selected = variant.id === selectedVariantId;
          const attempt = history.find((item) => hasUsedFullMockVariant(variant, [item]));

          return (
            <button
              key={variant.id}
              type="button"
              aria-pressed={selected}
              aria-label={`Mock ${mockNumber}${attempt ? `, completed, score ${attempt.rawScore} out of 40` : ", not completed"}`}
              onClick={() => onSelect(variant)}
              className={`min-h-32 rounded-2xl border p-4 text-left transition-colors ${selected ? "border-brand-400 bg-brand-500/10 ring-2 ring-brand-400/50" : "border-fg/15 bg-surface hover:border-slate-400"}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-lg font-bold text-fg">Mock {mockNumber}</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${attempt ? "bg-emerald-500/15 text-ink-success" : "bg-fg/10 text-fg"}`}>
                  {attempt ? "Completed" : "Not completed"}
                </span>
              </div>
              {attempt && (
                <p className="mt-2 text-sm font-medium text-ink-success">
                  {attempt.rawScore}/40 · {attempt.completedAt ? new Date(attempt.completedAt).toLocaleDateString() : "Previously completed"}
                </p>
              )}
              <p className="mt-3 line-clamp-2 text-xs leading-5 text-fg-muted">
                {variant.passages.map((passage) => passage.title).join(" · ")}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
