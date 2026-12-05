"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle,
  ClipboardCheck,
  Clock,
  Headphones,
  Highlighter,
  MessageSquare,
  PenLine,
  Play,
  Target,
  Trophy,
} from "lucide-react";
import { StatTile } from "@/components/ui/Card";
import { Stagger, StaggerItem } from "@/components/motion/Motion";
import DailyInspiration from "@/components/shared/DailyInspiration";
import DailyMissionsCard from "@/components/shared/DailyMissionsCard";
import ExamPlanCard from "@/components/progress/ExamPlanCard";
import { WeakSpotCard } from "@/components/progress/WeakSpots";
import XpCard from "@/components/gamification/XpCard";
import { useStudyActivity } from "@/hooks/useStudyActivity";
import { getAllProgress } from "@/lib/progressTracker";
import { useAuth } from "@/contexts/AuthContext";
import { loadSupabase } from '@/lib/supabase/lazy';
import { formatAggregateTime, getHomeMetricsSource, getMyReadingMetrics, getTashkentTodayRange } from '@/lib/reading/metrics.mjs';
import { requestOpenMigrationPrompt } from '@/lib/reading/migration-prompt-events.mjs';
import { requestHelpDialog } from '@/lib/help-dialog';

const DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function findLatestDraft(readingTests) {
  try {
    let latest = null;
    for (const test of readingTests) {
      const saved = JSON.parse(window.localStorage.getItem(`ielts-reading-${test.slug}`) || "null");
      const savedAt = Number(saved?.timestamp);
      const answered = Object.values(saved?.answers || {}).filter(Boolean).length;
      if (!answered || !Number.isFinite(savedAt) || Date.now() - savedAt > DRAFT_MAX_AGE_MS) continue;
      if (!latest || savedAt > latest.savedAt) latest = { test, savedAt, answered };
    }
    return latest;
  } catch {
    return null;
  }
}

export default function HomeDashboard({ readingTests }) {
  const { user, profile } = useAuth();
  const [greeting, setGreeting] = useState({ hello: "Welcome back", date: "" });
  const userId = user?.id;
  const [resumeDraft, setResumeDraft] = useState(null);
  const activity = useStudyActivity();
  const [todayStats, setTodayStats] = useState({
    readingTimeSeconds: 0,
    testsCompleted: 0,
    highlightsCreated: null,
    accuracy: null,
    source: 'local',
  });

  useEffect(() => {
    let isActive = true;
    const loadProgress = async () => {
      const range = getTashkentTodayRange();
      const [progress, todayMetrics] = await Promise.all([
        getAllProgress(userId),
        userId ? getMyReadingMetrics(await loadSupabase(), range.from, range.to) : Promise.resolve(null),
      ]);
      if (!isActive) return;
      const localAttemptHistoryExists = (progress || []).some((item) => (item.attemptHistory || []).length > 0);
      const allTimeMetrics = todayMetrics?.attempts === 0 && localAttemptHistoryExists
        ? await getMyReadingMetrics(await loadSupabase(), '1970-01-01T00:00:00.000Z', new Date(Date.now() + 86400000).toISOString())
        : null;
      if (!isActive) return;

      const todayProgress = (progress || []).filter(p => {
        const lastAttempt = new Date(p.lastAttempt);
        const today = new Date();
        return lastAttempt.toDateString() === today.toDateString();
      });

      const totalTime = todayProgress.reduce((sum, p) => sum + (p.totalTime || 0), 0);
      const completedPassages = todayProgress.filter((p) => p.completed);
      const completedTotals = completedPassages.reduce((totals, item) => {
        const test = readingTests.find((candidate) => candidate.slug === item.slug);
        const questionCount = (test?.passages?.[0]?.questionGroups || []).reduce(
          (groupTotal, group) => groupTotal + (group.questions?.length || 0),
          0,
        );
        totals.questions += questionCount;
        const scorePercent = Math.min(100, Math.max(0, Number(item.bestScore) || 0));
        totals.correct += (questionCount * scorePercent) / 100;
        return totals;
      }, { questions: 0, correct: 0 });

      const localStats = {
        readingTimeSeconds: totalTime,
        testsCompleted: completedPassages.length,
        highlightsCreated: "Not tracked",
        accuracy: completedTotals.questions
          ? Math.round((completedTotals.correct / completedTotals.questions) * 100)
          : null,
      };
      const source = getHomeMetricsSource(todayMetrics, allTimeMetrics, localAttemptHistoryExists);
      setTodayStats(source === 'server' ? {
        readingTimeSeconds: todayMetrics.total_seconds,
        testsCompleted: todayMetrics.attempts,
        highlightsCreated: todayMetrics.highlights_count,
        accuracy: todayMetrics.question_exposures ? todayMetrics.accuracy_percent : null,
        source,
      } : { ...localStats, source });
    };

    loadProgress();
    setResumeDraft(findLatestDraft(readingTests));
    const now = new Date();
    const hour = now.getHours();
    setGreeting({
      hello: hour < 5 ? "Good night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening",
      date: now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }),
    });
    return () => {
      isActive = false;
    };
  }, [userId, readingTests]);

  const firstName = (profile?.full_name || "").trim().split(/\s+/)[0];
  const statCards = [
    { icon: Clock, label: "Reading time", value: formatAggregateTime(todayStats.readingTimeSeconds), tone: "brand" },
    { icon: CheckCircle, label: "Tests done", value: todayStats.testsCompleted, tone: "success" },
    { icon: Highlighter, label: "Highlights", value: todayStats.highlightsCreated ?? "Not tracked", tone: "warning" },
    { icon: Target, label: "Accuracy", value: todayStats.accuracy === null ? "—" : `${todayStats.accuracy}%`, tone: "violet" },
  ];
  const practiceModes = [
    {
      href: "/reading",
      icon: BookOpen,
      title: "Reading passages",
      body: `${readingTests.length} timed passages with instant, question-by-question feedback.`,
      tone: "bg-brand-500/10 text-ink-brand",
    },
    {
      href: "/listening",
      icon: Headphones,
      title: "Listening tests",
      body: "Four-part tests in exam mode or practice mode, with saved results.",
      tone: "bg-violet-500/10 text-ink-violet",
    },
    {
      href: "/writing",
      icon: PenLine,
      title: "Writing tasks",
      body: "Task 1 and Task 2 with AI feedback on the four official criteria.",
      tone: "bg-accent-500/10 text-ink-orange",
    },
    {
      href: "/readingmock",
      icon: ClipboardCheck,
      title: "Reading mock",
      body: "Three passages, 40 questions and 60 minutes, with an approximate band.",
      tone: "bg-cyan-500/10 text-ink-info",
    },
    {
      href: "/full-mock",
      icon: Trophy,
      title: "Full IELTS mock",
      body: "Listening, Reading and Writing in exam-day order, with an overall band.",
      tone: "bg-emerald-500/10 text-ink-success",
    },
  ];
  const sourceNote = todayStats.source === "server"
    ? "Today in Asia/Tashkent, from your saved reading attempts."
    : todayStats.source === "local-older"
      ? "Older results are stored in this browser and are not saved to your account yet."
      : user
        ? "Today from this browser only; account metrics are unavailable right now."
        : "Today from this browser only. Sign in to keep your progress across devices.";

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      <header className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="animate-slide-up">
          <p className="eyebrow min-h-4">{greeting.date}</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">
            {greeting.hello}{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-2 max-w-xl text-fg-muted">Pick up where you left off, or start something new. Small daily sessions add up.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/reading" className="btn-primary">
            Start a passage <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link href="/full-mock" className="btn-secondary">Full mock</Link>
        </div>
      </header>

      {resumeDraft && (
        <section aria-label="Unfinished test" className="mb-8 animate-slide-up overflow-hidden rounded-[var(--radius-card)] border border-brand-500/25 bg-gradient-to-r from-brand-500/15 via-brand-500/5 to-transparent p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-500 text-white shadow-glow">
                <Play size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-fg">Continue your unfinished test</p>
                <p className="truncate text-sm text-fg-subtle">{resumeDraft.test.title} · {resumeDraft.answered} answered</p>
              </div>
            </div>
            <Link href={`/reading/${resumeDraft.test.slug}`} className="btn-primary shrink-0">
              Resume <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <section aria-labelledby="today-study-title" className="mb-8">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="today-study-title" className="font-display text-lg font-bold text-fg">Today&apos;s study</h2>
          <p className="text-xs text-fg-subtle">
            {sourceNote}
            {todayStats.source === "local-older" && <button type="button" onClick={requestOpenMigrationPrompt} className="ml-2 font-semibold text-ink-brand underline underline-offset-2">Save older results</button>}
          </p>
        </div>
        <Stagger inView={false} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {statCards.map(({ icon, label, value, tone }) => (
            <StaggerItem key={label}>
              <StatTile icon={icon} label={label} value={value} tone={tone} />
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <div className="mb-10 grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
        <ExamPlanCard activity={activity} />
        <div className="grid gap-6">
          <XpCard />
          <DailyMissionsCard />
          <WeakSpotCard stats={activity.ready ? activity.typeStats : null} />
        </div>
      </div>

      <section aria-labelledby="practice-modes-title" className="mb-10">
        <h2 id="practice-modes-title" className="mb-4 font-display text-xl font-bold text-fg">Practice</h2>
        <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {practiceModes.map(({ href, icon: Icon, title, body, tone }) => (
            <StaggerItem key={href}>
              <Link href={href} className="group flex h-full flex-col rounded-[var(--radius-card)] border border-fg/10 bg-surface p-5 shadow-card transition duration-300 hover:-translate-y-1 hover:border-fg/20 hover:shadow-lift">
                <span className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}>
                  <Icon size={21} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-fg">{title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-6 text-fg-subtle">{body}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-brand">
                  Start <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <DailyInspiration />
        <section className="flex flex-col justify-between gap-5 rounded-[var(--radius-card)] border border-fg/10 bg-surface p-6 shadow-card" aria-labelledby="feedback-title">
          <div>
            <h2 id="feedback-title" className="font-display text-lg font-bold text-fg">Found a bug or have a suggestion?</h2>
            <p className="mt-2 text-sm leading-6 text-fg-muted">If you spot a mistake in a passage or have an idea to improve the site, please let me know.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={(event) => requestHelpDialog(event.currentTarget, { category: "general" })} className="btn-primary">
              <MessageSquare size={18} aria-hidden="true" /> Send feedback
            </button>
            {user && <Link href="/my-feedback" className="btn-secondary">View my feedback</Link>}
          </div>
        </section>
      </div>
    </main>
  );
}
