"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BarChart3, ArrowLeft, BookOpen, CalendarDays, Clock, Share2, Target, TrendingUp } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getAllProgress } from '@/lib/progressTracker';
import { hasSupabaseConfig, loadSupabase } from '@/lib/supabase/lazy';
import { getReviewedQuestionCount } from '@/lib/reading/answer-review';
import { formatAggregateTime, getMyReadingMetrics } from '@/lib/reading/metrics.mjs';
import { requestOpenMigrationPrompt } from '@/lib/reading/migration-prompt-events.mjs';
import DataLoadingStatus from '@/components/shared/DataLoadingStatus';
import { ListeningStatsSection } from '@/components/listening/ListeningProgress';
import OverallBandCard from '@/components/progress/OverallBandCard';
import { WeakSpotsSection } from '@/components/progress/WeakSpots';

const LOCAL_STUDY_GOAL_KEY = 'ielts-reading-study-goal-v1';
const DEFAULT_STUDY_GOAL = { target_band: '6.5', exam_date: '', study_days_per_week: 4 };

export default function StatisticsView({ readingTests }) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const userId = user?.id;
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [goal, setGoal] = useState({ target_band: '6.5', exam_date: '', study_days_per_week: 4 });
  const [goalLoading, setGoalLoading] = useState(true);
  const [initialGoalLoaded, setInitialGoalLoaded] = useState(false);
  const [goalSaving, setGoalSaving] = useState(false);
  const [goalMessage, setGoalMessage] = useState('');
  const [shareMessage, setShareMessage] = useState('');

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

  useEffect(() => {
    if (!userId) {
      let localGoal = DEFAULT_STUDY_GOAL;
      try {
        const storedGoal = window.localStorage.getItem(LOCAL_STUDY_GOAL_KEY);
        if (storedGoal) {
          const parsedGoal = JSON.parse(storedGoal);
          const targetBand = Number(parsedGoal?.target_band);
          const studyDays = Number(parsedGoal?.study_days_per_week);
          localGoal = {
            target_band: Number.isFinite(targetBand) && targetBand >= 4 && targetBand <= 9
              ? targetBand.toFixed(1)
              : DEFAULT_STUDY_GOAL.target_band,
            exam_date: typeof parsedGoal?.exam_date === 'string' ? parsedGoal.exam_date : '',
            study_days_per_week: Number.isInteger(studyDays) && studyDays >= 2 && studyDays <= 7
              ? studyDays
              : DEFAULT_STUDY_GOAL.study_days_per_week,
          };
        }
      } catch {
        localGoal = DEFAULT_STUDY_GOAL;
      }
      setGoal(localGoal);
      setGoalLoading(false);
      setInitialGoalLoaded(true);
      setGoalMessage('');
      return;
    }
    setGoalLoading(true);
    setInitialGoalLoaded(false);
    if (!hasSupabaseConfig) {
      setGoalMessage('Study goals are unavailable because the database is not configured.');
      setInitialGoalLoaded(true);
      setGoalLoading(false);
      return;
    }
    let active = true;

    loadSupabase()
      .then((client) => client
        .from('study_goals')
        .select('target_band, exam_date, study_days_per_week')
        .eq('user_id', userId)
        .maybeSingle())
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setGoalMessage('Could not load your saved study goal.');
        } else if (data) {
          setGoal({
            target_band: Number(data.target_band || 6.5).toFixed(1),
            exam_date: data.exam_date || '',
            study_days_per_week: data.study_days_per_week || 4,
          });
        } else {
          setGoal(DEFAULT_STUDY_GOAL);
        }
        setInitialGoalLoaded(true);
        setGoalLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setGoalMessage('Could not load your saved study goal.');
        setGoalLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const saveGoal = async (event) => {
    event.preventDefault();
    if (!initialGoalLoaded) {
      setGoalMessage('Please wait for your saved goal to load before saving.');
      return;
    }
    setGoalSaving(true);
    setGoalMessage('');

    try {
      if (!userId) {
        window.localStorage.setItem(LOCAL_STUDY_GOAL_KEY, JSON.stringify({
          target_band: Number(goal.target_band),
          exam_date: goal.exam_date || '',
          study_days_per_week: Number(goal.study_days_per_week),
        }));
        setGoalMessage('Your study plan is saved on this device.');
        return;
      }
      const supabase = await loadSupabase();
      if (!supabase) {
        setGoalMessage('Study goals are unavailable because the database is not configured.');
        return;
      }
      const { error } = await supabase.from('study_goals').upsert({
        user_id: userId,
        target_band: Number(goal.target_band),
        exam_date: goal.exam_date || null,
        study_days_per_week: Number(goal.study_days_per_week),
      }, { onConflict: 'user_id' });

      setGoalMessage(error ? 'Could not save your study goal. Please try again.' : 'Your study plan is saved.');
    } catch {
      setGoalMessage('Could not save your study goal. Please try again.');
    } finally {
      setGoalSaving(false);
    }
  };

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
      `Exam date: ${goal.exam_date || 'Not set'}`,
      `Study days per week: ${goal.study_days_per_week}`,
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

  const daysUntilExam = (() => {
    if (!goal.exam_date) return null;
    const [year, month, day] = goal.exam_date.split('-').map(Number);
    const examDay = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.ceil((examDay.getTime() - today.getTime()) / 86400000);
  })();
  const plannedStudyDays = Number(goal.study_days_per_week);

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

        <OverallBandCard />

        <WeakSpotsSection />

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

        <section aria-labelledby="study-plan-title" className="mb-8 rounded-2xl border border-brand-400/25 bg-brand-500/10 p-6">
          <div className="mb-5 flex items-center gap-3">
            <CalendarDays className="text-ink-brand" size={22} aria-hidden="true" />
            <div>
              <h2 id="study-plan-title" className="text-xl font-bold text-fg">Your study plan</h2>
              <p className="text-sm text-fg-muted">Set your target, exam date, and weekly reading routine.</p>
            </div>
          </div>

          <form onSubmit={saveGoal} className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
            <div>
              <label htmlFor="target-band" className="mb-2 block text-sm font-medium text-fg">Target IELTS band</label>
              <select
                id="target-band"
                value={goal.target_band}
                onChange={(event) => setGoal((current) => ({ ...current, target_band: event.target.value }))}
                className="theme-form-control w-full rounded-lg border border-fg/10 bg-surface px-3 py-2 text-fg"
                disabled={goalLoading || goalSaving}
              >
                {Array.from({ length: 11 }, (_, index) => (4 + index * 0.5).toFixed(1)).map((band) => <option key={band} value={band}>{band}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="exam-date" className="mb-2 block text-sm font-medium text-fg">Exam date (optional)</label>
              <input
                id="exam-date"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={goal.exam_date}
                onChange={(event) => setGoal((current) => ({ ...current, exam_date: event.target.value }))}
                className="theme-form-control w-full rounded-lg border border-fg/10 bg-surface px-3 py-2 text-fg"
                disabled={goalLoading || goalSaving}
              />
            </div>
            <div>
              <label htmlFor="study-days" className="mb-2 block text-sm font-medium text-fg">Study days per week</label>
              <select
                id="study-days"
                value={goal.study_days_per_week}
                onChange={(event) => setGoal((current) => ({ ...current, study_days_per_week: Number(event.target.value) }))}
                className="theme-form-control w-full rounded-lg border border-fg/10 bg-surface px-3 py-2 text-fg"
                disabled={goalLoading || goalSaving}
              >
                {[2, 3, 4, 5, 6, 7].map((days) => <option key={days} value={days}>{days} days</option>)}
              </select>
            </div>
            <button
              type="submit"
              disabled={goalLoading || goalSaving}
              className="min-h-11 rounded-xl bg-brand-500 px-4 py-2 font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2 sm:justify-self-start"
            >
              {goalSaving ? 'Saving…' : 'Save study plan'}
            </button>
          </form>

          <p className="mb-6 text-xs text-fg-subtle">
            {userId ? 'Your plan is saved to your account.' : 'You can use this for free without an account. Your plan stays in this browser on this device.'}
          </p>

          {goalMessage && <p role="status" className="mb-4 text-sm text-fg">{goalMessage}</p>}

          {goalLoading ? (
            <p role="status" className="text-sm text-fg-muted">Loading your saved study goal…</p>
          ) : daysUntilExam !== null && daysUntilExam < 0 ? (
            <p role="status" className="text-sm text-ink-warning">That exam date has passed. Choose a future date to get a countdown.</p>
          ) : (
            <div className="rounded-xl border border-fg/10 bg-canvas/40 p-4">
              <p className="text-sm leading-6 text-fg-muted">
                Work toward band {goal.target_band}. Aim for {plannedStudyDays} reading practice {plannedStudyDays === 1 ? 'session' : 'sessions'} each week. For each session, complete one timed passage, then review the answers and explanations. {daysUntilExam !== null ? `Your exam is in ${daysUntilExam} days.` : 'Add an exam date to see your countdown.'}
                {daysUntilExam !== null && daysUntilExam > 0 && daysUntilExam <= 14 ? ' With less than two weeks left, consider adding practice days if your schedule allows.' : ''}
              </p>
              <div className="mt-5 border-t border-fg/10 pt-4">
                <p className="mb-3 text-sm text-fg-muted">Share a summary with a teacher or tutor when you choose. Nothing is shared until you press the button.</p>
                <button
                  type="button"
                  onClick={shareProgress}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-fg/15 bg-fg/5 px-4 py-2 text-sm font-semibold text-fg transition hover:bg-fg/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300"
                >
                  <Share2 size={16} aria-hidden="true" />
                  Share progress report
                </button>
                {shareMessage && <p role="status" className="mt-3 text-sm text-fg-muted">{shareMessage}</p>}
              </div>
            </div>
          )}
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
