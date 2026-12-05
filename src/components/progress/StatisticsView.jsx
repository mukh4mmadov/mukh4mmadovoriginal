"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BarChart3, ArrowLeft, BookOpen, CalendarDays, Clock, Share2, Target, TrendingUp } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getAllProgress } from '@/lib/progressTracker';
import { loadSupabase } from '@/lib/supabase/lazy';
import { getReviewedQuestionCount } from '@/lib/reading/answer-review';
import { formatAggregateTime, getMyReadingMetrics } from '@/lib/reading/metrics.mjs';
import { requestOpenMigrationPrompt } from '@/lib/reading/migration-prompt-events.mjs';
import DataLoadingStatus from '@/components/shared/DataLoadingStatus';
import { ListeningStatsSection } from '@/components/listening/ListeningProgress';
import OverallBandCard from '@/components/progress/OverallBandCard';
import { WeakSpotsSection } from '@/components/progress/WeakSpots';
import ExamPlanCard from '@/components/progress/ExamPlanCard';
import { useStudyActivity } from '@/hooks/useStudyActivity';
import { useStudyGoal } from '@/hooks/useStudyGoal';


export default function StatisticsView({ readingTests }) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const userId = user?.id;
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [shareMessage, setShareMessage] = useState('');
  const activity = useStudyActivity();
  const { goal } = useStudyGoal(userId);

  useEffect(() => {
    if (isLoading) return;
    let isActive = true;
    setLoading(true);
    setLoadError("");

    let timeoutId;
    const metricsRequest = Promise.all([
      getAllProgress(userId),
      userId
        ? loadSupabase().then((client) => getMyReadingMetrics(client, '1970-01-01T00:00:00.000Z', new Date().toISOString()))
        : Promise.resolve(null),
    ]);
    const timeoutRequest = new Promise((_, reject) => {
      timeoutId = window.setTimeout(() => reject(new Error("Statistics took too long to load.")), 12000);
    });

    Promise.race([metricsRequest, timeoutRequest]).then(([progress, serverMetrics]) => {
        if (!isActive) return;

        const completedProgress = (progress || []).filter((item) => item.completed);
        const tests = readingTests;
        const questionAttempts = completedProgress.flatMap((item) =>
          (item.attemptHistory || []).map((attempt) => ({ slug: item.slug, ...attempt })),
        );
        const masteryCounts = new Map();
        let answeredQuestions = 0;
        let correctResponses = 0;
        questionAttempts.forEach((attempt) => {
          (attempt.questionResults || []).forEach((result) => {
            if (!result.answered) return;
            answeredQuestions += 1;
            if (result.correct) {
              correctResponses += 1;
              const key = `${attempt.slug}:${result.id}`;
              masteryCounts.set(key, (masteryCounts.get(key) || 0) + 1);
            }
          });
        });
        const completedTotals = completedProgress.reduce((totals, item) => {
          const test = tests.find((candidate) => candidate.slug === item.slug);
          const passage = test?.passages?.[0];
          const count = passage?.questionGroups?.reduce(
            (groupTotal, group) => groupTotal + (group.questions?.length || 0),
            0,
          ) || 0;
          totals.questions += count;
          const scorePercent = Math.min(100, Math.max(0, Number(item.bestScore) || 0));
          totals.correct += (count * scorePercent) / 100;
          return totals;
        }, { questions: 0, correct: 0 });

        const localStats = {
          total_passages_completed: completedProgress.length,
          total_time_spent_seconds: (progress || []).reduce(
            (total, item) => total + (Number(item.totalTime) || 0),
            0,
          ),
          total_questions_answered: completedTotals.questions,
          correct_answers: Math.round(completedTotals.correct),
          accuracy_rate: completedTotals.questions
            ? Math.round((completedTotals.correct / completedTotals.questions) * 100)
            : 0,
          question_attempts: answeredQuestions,
          correct_responses: correctResponses,
          reviewed_questions: getReviewedQuestionCount(userId),
          mastered_questions: [...masteryCounts.values()].filter((correctAttempts) => correctAttempts >= 3).length,
          has_detailed_question_history: questionAttempts.length > 0,
          highlights_count: null,
          source: userId ? 'local' : 'guest-local',
        };
        const useServerMetrics = serverMetrics && (serverMetrics.attempts > 0 || questionAttempts.length === 0);
        setStats(useServerMetrics ? {
          ...localStats,
          total_passages_completed: serverMetrics.attempts,
          total_time_spent_seconds: serverMetrics.total_seconds,
          total_questions_answered: serverMetrics.question_exposures,
          correct_answers: serverMetrics.correct,
          accuracy_rate: serverMetrics.question_exposures ? serverMetrics.accuracy_percent : 0,
          question_attempts: serverMetrics.answered,
          correct_responses: serverMetrics.correct,
          highlights_count: serverMetrics.highlights_count,
          source: 'server',
        } : { ...localStats, source: serverMetrics?.attempts === 0 && questionAttempts.length > 0 ? 'local-older' : 'local' });
        setLoading(false);
      }).catch(() => {
        if (!isActive) return;
        setStats(null);
        setLoadError("Your statistics could not be loaded. Check your connection and retry.");
        setLoading(false);
    }).finally(() => {
      window.clearTimeout(timeoutId);
    });

    return () => {
      isActive = false;
      window.clearTimeout(timeoutId);
    };
  }, [userId, isLoading, loadAttempt, readingTests]);

  const shareProgress = async () => {
    const report = [
      'My IELTS Reading progress',
      `Tests completed: ${stats?.total_passages_completed || 0}`,
      `Question exposures: ${stats?.total_questions_answered || 0}`,
      `Accuracy: ${stats?.total_questions_answered ? `${stats.accuracy_rate}%` : 'Not enough completed results yet'}`,
      `Answers submitted: ${stats?.question_attempts || 0}`,
      `Correct responses across attempts: ${stats?.correct_responses || 0}`,
      `Mastered questions: ${stats?.mastered_questions || 0}`,
      `Reading time: ${formatAggregateTime(stats?.total_time_spent_seconds || 0)}`,
      `Exam date: ${goal?.exam_date || 'Not set'}`,
      `Study days per week: ${goal?.study_days_per_week || 'Not set'}`,
    ].join('\n');

    try {
      if (navigator.share) {
        await navigator.share({ title: 'My IELTS Reading progress', text: report });
        setShareMessage('Choose where to send your progress report from your device share menu.');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(report);
        setShareMessage('Progress report copied. You can paste it into a message to your teacher.');
      } else {
        const file = new Blob([report], { type: 'text/plain;charset=utf-8' });
        const fileUrl = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = fileUrl;
        link.download = 'ielts-reading-progress.txt';
        link.click();
        URL.revokeObjectURL(fileUrl);
        setShareMessage('Progress report downloaded. You can send the file to your teacher.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setShareMessage('Could not share the report. Please try again.');
    }
  };

  if (isLoading || loading) { return <DataLoadingStatus label="Statistics" onRetry={() => setLoadAttempt((attempt) => attempt + 1)} />; }

  if (loadError) {
    return <main className="mx-auto min-h-[70vh] max-w-2xl px-4 py-16 text-center"><h1 className="text-3xl font-extrabold text-fg font-display tracking-tight">Statistics are unavailable</h1><p role="alert" className="mt-3 text-fg-muted">{loadError}</p><button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)} className="mt-6 min-h-11 rounded-lg bg-brand-500 px-5 font-semibold text-white">Retry</button></main>;
  }

  return (
    <main className="min-h-screen bg-canvas">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-fg-subtle hover:text-fg mb-6 transition-colors"
        >
          <ArrowLeft size={20} />
          Back
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-fg mb-2 font-display tracking-tight">Your Statistics</h1>
          <p className="text-fg-subtle">{stats?.source === 'server' ? 'All-time totals from saved reading attempts.' : stats?.source === 'local-older' ? 'Older results are not saved to your account yet.' : stats?.source === 'guest-local' ? 'Guest progress is stored in this browser and is not synced across devices.' : 'All-time local summary; server attempt metrics are unavailable.'}</p>
          {stats?.source === 'local-older' && <button type="button" onClick={requestOpenMigrationPrompt} className="mt-2 text-sm text-ink-brand underline underline-offset-2 hover:text-fg">Save older results to your account</button>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="bg-surface shadow-card backdrop-blur-xl border border-fg/10 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <BookOpen className="w-5 h-5 text-ink-info" />
              <p className="text-fg-subtle text-sm">Tests Completed</p>
            </div>
            <p className="text-3xl font-bold text-fg">{stats?.total_passages_completed || 0}</p>
          </div>

          <div className="bg-surface shadow-card backdrop-blur-xl border border-fg/10 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="w-5 h-5 text-ink-violet" />
              <p className="text-fg-subtle text-sm">Time Spent</p>
            </div>
            <p className="text-3xl font-bold text-fg">{formatAggregateTime(stats?.total_time_spent_seconds || 0)}</p>
          </div>

          <div className="bg-surface shadow-card backdrop-blur-xl border border-fg/10 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <Target className="w-5 h-5 text-ink-success" />
              <p className="text-fg-subtle text-sm">Question Exposures</p>
            </div>
            <p className="text-3xl font-bold text-fg">{stats?.total_questions_answered || 0}</p>
          </div>

          <div className="bg-surface shadow-card backdrop-blur-xl border border-fg/10 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <CalendarDays className="w-5 h-5 text-ink-warning" />
              <p className="text-fg-subtle text-sm">Highlights</p>
            </div>
            <p className="text-3xl font-bold text-fg">{stats?.highlights_count == null ? 'Not tracked' : stats.highlights_count}</p>
          </div>

          <div className="bg-surface shadow-card backdrop-blur-xl border border-fg/10 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-5 h-5 text-ink-orange" />
              <p className="text-fg-subtle text-sm">Accuracy Rate</p>
            </div>
            <p className="text-3xl font-bold text-fg">{stats?.total_questions_answered ? `${stats.accuracy_rate}%` : '—'}</p>
          </div>
        </div>

        <OverallBandCard estimate={activity.estimate} />

        <WeakSpotsSection stats={activity.ready ? activity.typeStats : null} />

        <section aria-labelledby="question-progress-title" className="mb-8 rounded-2xl border border-fg/10 bg-surface shadow-card p-6">
          <div className="mb-5">
            <h2 id="question-progress-title" className="text-xl font-bold text-fg">Question learning progress</h2>
            <p className="mt-1 text-sm text-fg-subtle">Detailed question tracking starts with submissions made after this update. Older results did not save individual answers.</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-fg/10 bg-fg/5 p-4">
              <p className="text-sm text-fg-subtle">Answers submitted</p>
              <p className="mt-2 text-2xl font-bold text-fg">{stats?.question_attempts || 0}</p>
              <p className="mt-1 text-xs text-fg-faint">Answered questions across saved test attempts</p>
            </div>
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4">
              <p className="text-sm text-fg-subtle">Correct responses</p>
              <p className="mt-2 text-2xl font-bold text-ink-success">{stats?.correct_responses || 0}</p>
              <p className="mt-1 text-xs text-fg-faint">Correct answers across those attempts</p>
            </div>
            <div className="rounded-xl border border-brand-400/20 bg-brand-400/5 p-4">
              <p className="text-sm text-fg-subtle">Mistakes reviewed</p>
              <p className="mt-2 text-2xl font-bold text-ink-brand">{stats?.reviewed_questions || 0}</p>
              <p className="mt-1 text-xs text-fg-faint">Distinct questions marked reviewed in this browser</p>
            </div>
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
              <p className="text-sm text-fg-subtle">Mastered questions</p>
              <p className="mt-2 text-2xl font-bold text-ink-warning">{stats?.mastered_questions || 0}</p>
              <p className="mt-1 text-xs text-fg-faint">Answered correctly on at least 3 submitted attempts</p>
            </div>
          </div>
        </section>

        <ListeningStatsSection />

        <div className="mb-8">
          <ExamPlanCard activity={activity} />
        </div>

        <section aria-labelledby="share-progress-title" className="mb-8 rounded-2xl border border-fg/10 bg-surface p-6 shadow-card">
          <h2 id="share-progress-title" className="text-xl font-bold text-fg">Share your progress</h2>
          <p className="mb-4 mt-1 text-sm text-fg-muted">Send a summary to a teacher or tutor when you choose. Nothing is shared until you press the button.</p>
          <button
            type="button"
            onClick={shareProgress}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-fg/15 bg-fg/5 px-4 py-2 text-sm font-semibold text-fg transition hover:bg-fg/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300"
          >
            <Share2 size={16} aria-hidden="true" />
            Share progress report
          </button>
          {shareMessage && <p role="status" className="mt-3 text-sm text-fg-muted">{shareMessage}</p>}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface shadow-card backdrop-blur-xl border border-fg/10 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-fg mb-4 flex items-center gap-2">
              <BarChart3 size={20} />
              Performance Overview
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-fg-subtle">Question Exposures</span>
                <span className="text-fg font-medium">{stats?.total_questions_answered || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-fg-subtle">Correct Answers</span>
                <span className="text-ink-success font-medium">{stats?.correct_answers || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-fg-subtle">Accuracy Rate</span>
                <span className="text-fg font-medium">{stats?.total_questions_answered ? `${stats.accuracy_rate}%` : '—'}</span>
              </div>
            </div>
          </div>

          <div className="bg-surface shadow-card backdrop-blur-xl border border-fg/10 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-fg mb-4 flex items-center gap-2">
              <Target size={20} />
              How your statistics are counted
            </h3>
            <p className="text-sm leading-6 text-fg-subtle">
              Exact attempt metrics include every question in each saved attempt, including skipped questions. Accuracy is total correct answers divided by total question exposures, rounded once. Answered-question totals count selected answers. Detailed mastery and review counts remain local to this browser.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
