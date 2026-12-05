"use client";

import Link from "next/link";
import { ArrowRight, Crosshair } from "lucide-react";
import { useReadingTypeStats } from "@/hooks/useReadingTypeStats";
import { MIN_TYPE_SAMPLE, pickFocusType } from "@/lib/progress/weak-spots.mjs";

const percent = (accuracy) => `${Math.round(accuracy * 100)}%`;
const LEVEL_STYLES = {
  strong: { text: "text-ink-success", bar: "bg-ink-success", badge: "border-emerald-400/30 bg-emerald-400/10 text-ink-success" },
  fair: { text: "text-ink-warning", bar: "bg-ink-warning", badge: "border-amber-400/30 bg-amber-400/10 text-ink-warning" },
  weak: { text: "text-ink-danger", bar: "bg-ink-danger", badge: "border-rose-400/30 bg-rose-400/10 text-ink-danger" },
};
const sourceNote = (entry) => [entry.practice && `${entry.practice} in practice`, entry.mock && `${entry.mock} in mocks`].filter(Boolean).join(", ");

function TypeRow({ entry }) {
  const style = LEVEL_STYLES[entry.level.id];
  return (
    <li className="rounded-xl border border-fg/10 bg-fg/[0.03] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-fg">{entry.label}</p>
        {entry.enough
          ? <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}>{entry.level.label}</span>
          : <span className="rounded-full border border-fg/10 px-2.5 py-0.5 text-xs text-fg-subtle">Not enough answers yet</span>}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-fg/10" role="presentation">
          <div className={`h-full rounded-full ${entry.enough ? style.bar : "bg-fg/30"}`} style={{ width: percent(entry.accuracy) }} />
        </div>
        <span className={`w-11 text-right text-sm font-bold tabular-nums ${entry.enough ? style.text : "text-fg-subtle"}`}>{percent(entry.accuracy)}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-fg-subtle">
        <span>{entry.correct} of {entry.total} correct · {sourceNote(entry)}</span>
        {entry.drill && <Link href={entry.drill.href} className="font-semibold text-ink-brand underline-offset-2 hover:underline">Drill this type</Link>}
      </div>
    </li>
  );
}

function FocusCallout({ focus }) {
  return (
    <div className="mb-5 flex flex-col gap-4 rounded-xl border border-brand-400/25 bg-brand-500/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-brand">Focus next</p>
        <p className="mt-1 font-semibold text-fg">{focus.label}: {percent(focus.accuracy)} correct</p>
        <p className="mt-1 text-sm text-fg-muted">{focus.drill.tip}</p>
      </div>
      <Link href={focus.drill.href} className="btn-primary shrink-0">Drill 10 questions <ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
  );
}

export function WeakSpotsSection() {
  const stats = useReadingTypeStats();
  const focus = pickFocusType(stats);

  return (
    <section aria-labelledby="weak-spots-title" className="mb-8 rounded-2xl border border-fg/10 bg-surface p-6 shadow-card">
      <div className="mb-5">
        <h2 id="weak-spots-title" className="flex items-center gap-2 text-xl font-bold text-fg"><Crosshair size={20} className="text-ink-brand" aria-hidden="true" /> Reading question types</h2>
        <p className="mt-1 text-sm text-fg-subtle">Your accuracy on each question type across practice passages and Reading mocks, weakest first. A type is rated after {MIN_TYPE_SAMPLE} answers.</p>
      </div>
      {stats == null ? (
        <p role="status" className="text-sm text-fg-muted">Loading your question types…</p>
      ) : stats.length === 0 ? (
        <div className="rounded-xl border border-dashed border-fg/15 p-5 text-sm text-fg-muted">
          Finish a Reading passage or mock to see which question types you miss most.{" "}
          <Link href="/reading" className="font-semibold text-ink-brand underline underline-offset-2">Start a passage</Link>
        </div>
      ) : (
        <>
          {focus && <FocusCallout focus={focus} />}
          <ul className="grid gap-3 md:grid-cols-2">
            {stats.map((entry) => <TypeRow key={entry.type} entry={entry} />)}
          </ul>
        </>
      )}
    </section>
  );
}

export function WeakSpotCard({ stats }) {
  if (stats == null) return null;
  const focus = pickFocusType(stats);
  const rated = stats.filter((entry) => entry.enough);

  return (
    <section aria-labelledby="weak-spot-card-title" className="rounded-[var(--radius-card)] border border-fg/10 bg-surface p-5 shadow-card sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="weak-spot-card-title" className="flex items-center gap-2 text-lg font-semibold text-fg"><Crosshair size={20} className="text-ink-brand" aria-hidden="true" /> Weakest question type</h2>
        {stats.length > 0 && <Link href="/statistics#weak-spots-title" className="shrink-0 text-xs font-semibold text-ink-brand underline-offset-2 hover:underline">All types</Link>}
      </div>
      {focus ? (
        <>
          <p className="mt-3 font-display text-xl font-bold text-fg">{focus.label}</p>
          <p className="mt-1 text-sm text-fg-muted"><span className={`font-semibold ${LEVEL_STYLES[focus.level.id].text}`}>{percent(focus.accuracy)} correct</span> over {focus.total} questions</p>
          <p className="mt-2 text-sm text-fg-subtle">{focus.drill.tip}</p>
          <Link href={focus.drill.href} className="btn-primary mt-4">Drill 10 questions <ArrowRight size={16} aria-hidden="true" /></Link>
        </>
      ) : rated.length > 0 ? (
        <>
          <p className="mt-3 text-sm text-fg-muted">Every rated type is at 80% or higher. Check yourself under exam conditions.</p>
          <Link href="/readingmock" className="btn-secondary mt-4">Take a Reading mock</Link>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm text-fg-muted">Answer at least {MIN_TYPE_SAMPLE} questions of one type in practice or a mock, and your weakest type will show here with a drill to fix it.</p>
          <Link href="/reading" className="btn-secondary mt-4">Start a passage</Link>
        </>
      )}
    </section>
  );
}
