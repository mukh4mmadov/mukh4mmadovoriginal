"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, ChevronDown, ChevronUp, FileText, History, PenLine } from "lucide-react";
import writingTasks, { WRITING_TASK_RULES } from "@/data/writingTasks";
import { useWritingHistory } from "@/hooks/useWritingHistory";
import { summarizeWritingHistory } from "@/lib/writing/writing-history.mjs";
import WritingFeedback from "@/components/writing/WritingFeedback";

const FILTERS = [
  { id: "all", label: "All tasks" },
  { id: "1", label: "Task 1 · reports" },
  { id: "2", label: "Task 2 · essays" },
];
const formatBand = (band) => (band == null ? "—" : Number(band).toFixed(1));

export default function WritingPage() {
  const [filter, setFilter] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  const { history, accountUserId } = useWritingHistory();
  const summary = useMemo(() => summarizeWritingHistory(history), [history]);
  const tasks = writingTasks.filter((task) => filter === "all" || String(task.task) === filter);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      <p className="mb-2 eyebrow">Writing practice</p>
      <h1 className="section-title mb-4">Write, then get examiner-style feedback</h1>
      <p className="section-subtitle mb-8 max-w-2xl">
        Timed IELTS Academic Writing tasks with a live word count. Submit your response for AI feedback on the four official criteria and an estimated band.
      </p>

      <div className="mb-8 grid gap-3 sm:grid-cols-2">
        {[1, 2].map((number) => (
          <div key={number} className="rounded-2xl border border-fg/10 bg-surface p-4 shadow-card">
            <p className="flex items-center gap-2 font-semibold text-fg">
              {number === 1 ? <BarChart3 size={18} className="text-ink-brand" aria-hidden="true" /> : <FileText size={18} className="text-ink-brand" aria-hidden="true" />}
              Task {number}: {number === 1 ? "describe a visual" : "write an essay"}
            </p>
            <p className="mt-1 text-sm text-fg-subtle">
              {WRITING_TASK_RULES[number].minutes} minutes · at least {WRITING_TASK_RULES[number].minWords} words{number === 2 ? " · worth twice as much as Task 1" : ""}
            </p>
          </div>
        ))}
      </div>

      <section className="mb-8 flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border border-brand-500/25 bg-gradient-to-br from-brand-500/15 via-surface to-surface p-5 shadow-card sm:p-6 sm:flex-row sm:items-center" aria-labelledby="writing-test-promo">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-brand">Full exam simulation</p>
          <h2 id="writing-test-promo" className="mt-1 text-lg font-bold text-fg">Task 1 + Task 2 · 60 minutes</h2>
          <p className="mt-1 text-sm text-fg-muted">Write both tasks in the exam layout and get an overall Writing band.</p>
        </div>
        <Link href="/writing/test" className="btn-primary shrink-0">Start a full Writing test</Link>
      </section>

      <div role="group" aria-label="Filter writing tasks" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
            className={`min-h-10 rounded-full border px-4 text-sm font-medium transition ${filter === item.id ? "border-brand-500/50 bg-brand-500/15 text-ink-brand" : "border-fg/10 text-fg-muted hover:bg-fg/5"}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {tasks.map((task) => {
          const stats = summary.get(task.slug);
          return (
            <Link key={task.slug} href={`/writing/${task.slug}`} className="surface-card group flex flex-col hover:border-brand-500/30">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-brand">Task {task.task} · {task.type}</p>
              <h2 className="mt-1 font-display text-xl font-bold text-fg">{task.title}</h2>
              <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-fg-subtle">{task.prompt}</p>
              {stats && (
                <p className="mt-3 text-xs text-ink-success">
                  Best band {formatBand(stats.best)} · {stats.attempts} {stats.attempts === 1 ? "attempt" : "attempts"}
                </p>
              )}
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-brand">
                <PenLine size={16} aria-hidden="true" /> {stats ? "Write again" : "Start writing"}
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </div>

      <section className="mt-12" aria-labelledby="writing-history-title">
        <h2 id="writing-history-title" className="flex items-center gap-2 text-2xl font-bold text-fg">
          <History size={22} className="text-ink-brand" aria-hidden="true" /> Your feedback history
        </h2>
        <p className="mb-4 mt-1 text-sm text-fg-subtle">
          {accountUserId ? "Responses you submit are saved to your account." : "Sign in to get feedback; your results will appear here."}
        </p>
        {history.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-fg/10 p-6 text-center text-sm text-fg-subtle">No feedback yet. Choose a task above to start.</p>
        ) : (
          <ul className="space-y-2">
            {history.slice(0, 15).map((item) => {
              const task = writingTasks.find((candidate) => candidate.slug === item.taskSlug);
              const expanded = expandedId === item.id;
              return (
                <li key={item.id} className="rounded-xl border border-fg/10 bg-fg/[0.03]">
                  <button type="button" aria-expanded={expanded} onClick={() => setExpandedId(expanded ? null : item.id)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left text-sm">
                    <span className="min-w-0 flex-1 font-semibold text-fg">{task?.title || item.taskSlug}</span>
                    <span className="text-fg-muted">Task {item.taskNumber}</span>
                    <span className="font-semibold text-fg">Band {formatBand(item.overall)}</span>
                    <time className="text-xs text-fg-subtle" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
                    {expanded ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
                  </button>
                  {expanded && (
                    <div className="space-y-4 border-t border-fg/10 p-4">
                      <details>
                        <summary className="cursor-pointer text-sm font-medium text-ink-brand">Show your response ({item.wordCount} words)</summary>
                        <p className="mt-2 whitespace-pre-wrap rounded-lg bg-fg/[0.04] p-3 text-sm leading-6 text-fg-muted">{item.essay}</p>
                      </details>
                      <WritingFeedback feedback={item.feedback} taskNumber={item.taskNumber} wordCount={item.wordCount} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
