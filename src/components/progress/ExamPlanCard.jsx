"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, CheckCircle2, Circle, Target } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useStudyGoal } from "@/hooks/useStudyGoal";
import { pickFocusType } from "@/lib/progress/weak-spots.mjs";
import { localDayKey } from "@/lib/missions/daily-missions.mjs";
import { buildExamPlan, daysUntil } from "@/lib/progress/exam-plan.mjs";
import { ensureTodayPlan, planSignature, taskStatus, todayPlanStorageKey, weekStatus } from "@/lib/progress/study-activity.mjs";

const BANDS = ["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"];
const STUDY_DAYS = [2, 3, 4, 5, 6, 7];
const formatBand = (band) => (band == null ? "—" : Number(band).toFixed(1));
const inputClass = "min-h-11 rounded-lg border border-fg/10 bg-fg/5 px-3 text-sm text-fg";
const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

function GoalForm({ goal, onSave, onCancel }) {
  const [examDate, setExamDate] = useState(goal.exam_date || "");
  const [target, setTarget] = useState(BANDS.includes(goal.target_band) ? goal.target_band : "6.5");
  const [studyDays, setStudyDays] = useState(STUDY_DAYS.includes(Number(goal.study_days_per_week)) ? Number(goal.study_days_per_week) : 4);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const today = localDayKey();
  const save = async (event) => {
    event.preventDefault();
    if (!examDate || examDate < today) { setError("Choose a date from today onwards."); return; }
    setSaving(true);
    try {
      await onSave({ exam_date: examDate, target_band: target, study_days_per_week: studyDays });
    } catch {
      setError("Your plan could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <form onSubmit={save} className="flex flex-wrap items-end gap-3">
      <label className="text-sm text-fg-muted">Exam date
        <input type="date" min={today} value={examDate} onChange={(event) => setExamDate(event.target.value)} className={`${inputClass} mt-1 block`} required />
      </label>
      <label className="text-sm text-fg-muted">Target band
        <select value={target} onChange={(event) => setTarget(event.target.value)} className={`${inputClass} mt-1 block`}>
          {BANDS.map((band) => <option key={band} value={band}>{band}</option>)}
        </select>
      </label>
      <label className="text-sm text-fg-muted">Study days a week
        <select value={studyDays} onChange={(event) => setStudyDays(Number(event.target.value))} className={`${inputClass} mt-1 block`}>
          {STUDY_DAYS.map((days) => <option key={days} value={days}>{days} days</option>)}
        </select>
      </label>
      <button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving…" : "Make my plan"}</button>
      {onCancel && <button type="button" onClick={onCancel} className="min-h-11 text-sm text-fg-subtle underline">Cancel</button>}
      {error && <p role="alert" className="w-full text-sm text-ink-danger">{error}</p>}
    </form>
  );
}

function WeekStrip({ week }) {
  const message = week.met
    ? (week.metBeforeToday && !week.studiedToday ? "Weekly goal met. Today is optional." : "Weekly goal met. Well done.")
    : week.behind
      ? `Study on each remaining day to reach ${Math.min(week.goal, week.done + week.days.filter((entry) => entry.future || (entry.isToday && !entry.studied)).length)} of ${week.goal} this week.`
      : `${week.goal - week.done} more study ${week.goal - week.done === 1 ? "day" : "days"} to reach your weekly goal.`;
  return (
    <div className="max-w-[17rem]">
      <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">This week · {week.done} of {week.goal} study days</p>
      <ol className="mt-2 flex gap-1.5" aria-label={`Study days this week: ${week.done} of ${week.goal}`}>
        {week.days.map((entry, index) => (
          <li key={entry.day} title={entry.day} className={`grid h-8 w-8 place-items-center rounded-full text-xs font-semibold ${entry.studied ? "bg-brand-500 text-white" : entry.future ? "border border-dashed border-fg/15 text-fg-faint" : "border border-fg/15 text-fg-subtle"} ${entry.isToday ? "ring-2 ring-brand-400 ring-offset-2 ring-offset-surface" : ""}`}>
            <span aria-hidden="true">{DAY_LETTERS[index]}</span>
            <span className="sr-only">{entry.day}{entry.studied ? ", studied" : ""}{entry.isToday ? ", today" : ""}</span>
          </li>
        ))}
      </ol>
      <p className={`mt-2 text-xs ${week.met ? "text-ink-success" : week.behind ? "text-ink-warning" : "text-fg-subtle"}`}>{message}</p>
    </div>
  );
}

function readStored(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

export default function ExamPlanCard({ activity }) {
  const { user } = useAuth();
  const userId = user?.id;
  const { goal, saveGoal } = useStudyGoal(userId);
  const [editing, setEditing] = useState(false);
  const [record, setRecord] = useState(null);
  const today = localDayKey();
  const daysLeft = daysUntil(goal?.exam_date, today);
  const week = useMemo(() => (activity?.ready && goal ? weekStatus(activity.events, today, goal.study_days_per_week) : null), [activity, goal, today]);

  useEffect(() => {
    if (!activity?.ready || !goal || !week || daysLeft == null) return;
    const key = todayPlanStorageKey(userId);
    const { record: next, fresh } = ensureTodayPlan(readStored(key), today, planSignature(goal), () => buildExamPlan({
      daysLeft,
      targetBand: Number(goal.target_band),
      estimate: activity.estimate,
      weakestQuestionType: pickFocusType(activity.typeStats),
      daysSinceFullMock: activity.daysSinceFullMock,
      savedWords: activity.savedWords,
      dueWords: activity.dueWords,
      weekGoalMet: week.metBeforeToday,
    }), activity.reviewedIds);
    if (fresh) {
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
      }
    }
    setRecord(next);
  }, [activity, goal, week, daysLeft, today, userId]);

  const tasks = useMemo(() => (record && activity?.ready
    ? record.plan.tasks.map((task) => taskStatus(task, activity.events, today, { reviewedIds: activity.reviewedIds, baselineReviewedIds: record.baselineReviewedIds }))
    : []), [record, activity, today]);

  if (!goal || !activity?.ready) return null;
  const save = async (next) => { await saveGoal(next); setEditing(false); };
  const plan = record?.plan;
  const doneCount = tasks.filter((task) => task.done).length;
  const showForm = daysLeft == null || daysLeft < 0 || editing || !plan;

  return (
    <section className="rounded-[var(--radius-card)] border border-fg/10 bg-surface p-5 shadow-card sm:p-6" aria-labelledby="exam-plan-title">
      {showForm ? (
        <>
          <h2 id="exam-plan-title" className="mb-1 flex items-center gap-2 text-lg font-semibold text-fg"><CalendarClock size={20} className="text-ink-brand" aria-hidden="true" /> {daysLeft != null && daysLeft < 0 ? "Your exam date has passed" : editing ? "Change your plan" : "When is your IELTS exam?"}</h2>
          <p className="mb-4 text-sm text-fg-subtle">Add your exam date, target band and how many days a week you can study. You get a countdown and a focus list for every day that ticks itself off as you practise.</p>
          <GoalForm goal={goal} onSave={save} onCancel={editing ? () => setEditing(false) : null} />
        </>
      ) : (
        <div className="grid gap-5">
          <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 border-b border-fg/10 pb-5">
          <div>
            <h2 id="exam-plan-title" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink-brand"><CalendarClock size={16} aria-hidden="true" /> Your exam</h2>
            <p className="mt-2 font-display text-5xl font-bold text-fg">{daysLeft}<span className="ml-2 text-lg font-semibold text-fg-muted">{daysLeft === 1 ? "day left" : "days left"}</span></p>
            <p className="mt-1 text-sm text-fg-subtle">{new Date(`${goal.exam_date}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "long" })}</p>
            <p className="mt-3 flex items-center gap-2 text-sm text-fg"><Target size={15} className="text-ink-brand" aria-hidden="true" /> Target {formatBand(goal.target_band)} · now {formatBand(activity.estimate.overall)}</p>
            {plan.gap != null && <p className={`mt-1 text-sm ${plan.gap > 0 ? "text-ink-warning" : "text-ink-success"}`}>{plan.gap > 0 ? `${plan.gap.toFixed(1)} band to go` : "You're at your target, keep it steady"}</p>}
            <button type="button" onClick={() => setEditing(true)} className="mt-3 text-xs text-fg-subtle underline hover:text-fg">Change date, target or study days</button>
          </div>
          {week && <WeekStrip week={week} />}
          </div>
          <div>
            <p className="text-sm font-semibold text-fg">{plan.phase.label}</p>
            <p className="mb-3 text-sm text-fg-subtle">{plan.light ? "You've met this week's study goal, so today's list is short and optional." : plan.phase.advice}</p>
            {tasks.length > 0 && (
              <>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">Today&apos;s focus</p>
                  <p className="text-xs font-semibold text-fg-subtle" aria-live="polite">{doneCount} of {tasks.length} done</p>
                </div>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {tasks.map((task) => (
                    <li key={task.id}>
                      <Link href={task.href} className={`flex min-h-16 items-center gap-3 rounded-xl border px-4 py-3 transition ${task.done ? "border-emerald-400/30 bg-emerald-400/[0.06]" : "border-fg/10 bg-fg/[0.03] hover:bg-fg/[0.06]"}`}>
                        {task.done
                          ? <CheckCircle2 size={20} className="shrink-0 text-ink-success" aria-label="Done" />
                          : <Circle size={20} className="shrink-0 text-fg-faint" aria-label="Not done yet" />}
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm font-medium ${task.done ? "text-fg-muted line-through decoration-fg/30" : "text-fg"}`}>{task.title}</span>
                          <span className="block text-xs text-fg-subtle">{task.target > 1 && !task.done ? `${task.progress} of ${task.target} · ` : ""}{task.why}</span>
                        </span>
                        {!task.done && <ArrowRight size={16} className="shrink-0 text-ink-brand" aria-hidden="true" />}
                      </Link>
                    </li>
                  ))}
                </ul>
                {doneCount === tasks.length && <p role="status" className="mt-3 text-sm font-semibold text-ink-success">Today&apos;s plan is done. See you tomorrow.</p>}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
