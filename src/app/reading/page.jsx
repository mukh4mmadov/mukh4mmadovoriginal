"use client";

import Link from "next/link";
import readingTestsModule from "@/data/readingTests_new";
import {
  Clock,
  ArrowRight,
  FileText,
  Search,
  Filter,
  CheckCircle2,
  ClipboardList,
  BookMarked,
  Target,
  CalendarDays,
  Flame,
  BookOpen,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { useState, useMemo, useEffect } from "react";
import { getAllProgress } from "@/lib/progressTracker";
import { useAuth } from "@/contexts/AuthContext";
import { getReviewQueue } from "@/lib/reading/answer-review";
import { readVocabulary } from "@/lib/vocabulary/vocabulary-notebook.mjs";
import { getPracticeSummary, getQuestionTypeAccuracy } from "@/lib/reading/practice-summary";

export default function ReadingListPage() {
  const { user } = useAuth();
  const readingTests = readingTestsModule?.readingTests || [];
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [completionFilter, setCompletionFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("recommended");
  const [progressData, setProgressData] = useState({});
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [reviewQueueCount, setReviewQueueCount] = useState(0);
  const [vocabularyCount, setVocabularyCount] = useState(0);
  const [draftData, setDraftData] = useState({});

  useEffect(() => {
    setReviewQueueCount(getReviewQueue(user?.id).length);
    setVocabularyCount(readVocabulary(window.localStorage, user?.id).length);
  }, [user?.id]);

  useEffect(() => {
    let isActive = true;
    const syncProgress = async () => {
      const data = {};
      const drafts = {};
      const [localProgress, accountProgress] = await Promise.all([
        getAllProgress(null),
        user?.id ? getAllProgress(user.id) : Promise.resolve([]),
      ]);
      for (const progress of [...localProgress, ...accountProgress]) {
        if (progress?.slug) data[progress.slug] = progress;
      }
      if (readingTests && readingTests.length > 0) {
        for (const test of readingTests) {
          try {
            const savedDraft = window.localStorage.getItem(`ielts-reading-${test.slug}`);
            if (savedDraft) {
              const parsedDraft = JSON.parse(savedDraft);
              const hasRecentTimestamp = Date.now() - Number(parsedDraft.timestamp) < 24 * 60 * 60 * 1000;
              const answered = Object.values(parsedDraft.answers || {}).filter(Boolean).length;
              if (hasRecentTimestamp && answered > 0) drafts[test.slug] = { answered };
            }
          } catch {
            drafts[test.slug] = null;
          }
        }
      }
      if (!isActive) return;
      setProgressData(data);
      setDraftData(drafts);
      setProgressLoaded(true);
    };

    setProgressLoaded(false);
    syncProgress();
    return () => {
      isActive = false;
    };
  }, [user?.id, readingTests]);

  const recommendation = useMemo(() => {
    if (!progressLoaded || !readingTests.length) return null;

    const completedTests = readingTests.filter(
      (test) => progressData[test.slug]?.completed,
    );
    const completedScores = completedTests
      .map((test) => Number(progressData[test.slug]?.bestScore))
      .filter((score) => Number.isFinite(score))
      .map((score) => Math.min(100, Math.max(0, score)));
    const averageScore = completedScores.length
      ? completedScores.reduce((total, score) => total + score, 0) / completedScores.length
      : null;

    if (completedTests.length === readingTests.length) {
      const lowestScoringTest = completedTests.reduce((lowest, test) => {
        const score = Number(progressData[test.slug]?.bestScore) || 0;
        return !lowest || score < (Number(progressData[lowest.slug]?.bestScore) || 0)
          ? test
          : lowest;
      }, null);

      return lowestScoringTest
        ? {
            test: lowestScoringTest,
            reason: `You have completed every passage. Review this one to improve your previous ${Math.round(Number(progressData[lowestScoringTest.slug]?.bestScore) || 0)}% best score.`,
            action: "Review passage",
          }
        : null;
    }

    const targetDifficulty = averageScore === null || averageScore < 60
      ? "easy"
      : averageScore < 80
        ? "medium"
        : "hard";
    const nextTest = readingTests.find(
      (test) => !progressData[test.slug]?.completed && test.difficulty === targetDifficulty,
    ) || readingTests.find((test) => !progressData[test.slug]?.completed);

    if (!nextTest) return null;

    const reason = averageScore === null
      ? "Start here to build your reading practice history."
      : averageScore < 60
        ? `Your average best score is ${Math.round(averageScore)}%. This easier passage is a good next step for building accuracy.`
        : averageScore < 80
          ? `Your average best score is ${Math.round(averageScore)}%. Continue with a medium-level passage.`
          : `Your average best score is ${Math.round(averageScore)}%. Try a harder passage for more challenge.`;

    return { test: nextTest, reason, action: "Start recommended passage" };
  }, [progressData, progressLoaded, readingTests]);

  const practiceSummary = useMemo(
    () => getPracticeSummary(progressData),
    [progressData],
  );
  const weakestQuestionType = useMemo(
    () => getQuestionTypeAccuracy(progressData)[0] || null,
    [progressData],
  );
  const dailyPassage = useMemo(() => {
    if (!readingTests.length) return null;
    const now = new Date();
    const utcDay = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / (24 * 60 * 60 * 1000));
    return readingTests[utcDay % readingTests.length];
  }, [readingTests]);
  const questionTypeRecommendation = useMemo(() => {
    if (!weakestQuestionType) return null;
    const passageWithType = readingTests.find((test) =>
      test.passages?.some((passage) =>
        passage.questionGroups?.some((group) =>
          group.questions?.some((question) => question.type === weakestQuestionType.type),
        ),
      ),
    );
    return passageWithType ? { test: passageWithType, skill: weakestQuestionType } : null;
  }, [readingTests, weakestQuestionType]);

  const filteredTests = useMemo(() => {
    if (!readingTests || readingTests.length === 0) return [];
    const filtered = readingTests.filter((t) => {
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        t.title.toLowerCase().includes(query) ||
        (t.subtitle || "").toLowerCase().includes(query);
      const matchesDifficulty =
        selectedDifficulty === "all" || t.difficulty === selectedDifficulty;
      const questions = t.passages.flatMap((passage) => passage.questionGroups.flatMap((group) => group.questions));
      const matchesType = selectedType === "all" || questions.some((question) => question.type === selectedType);
      const completed = Boolean(progressData[t.slug]?.completed);
      const matchesCompletion = completionFilter === "all" || (completionFilter === "completed" ? completed : !completed);
      return matchesSearch && matchesDifficulty && matchesType && matchesCompletion;
    });
    if (sortOrder === "title") filtered.sort((a, b) => a.title.localeCompare(b.title));
    if (sortOrder === "shortest") filtered.sort((a, b) => a.passages[0].wordCount - b.passages[0].wordCount);
    if (sortOrder === "questions") filtered.sort((a, b) => a.passages[0].questionGroups.flatMap((g) => g.questions).length - b.passages[0].questionGroups.flatMap((g) => g.questions).length);
    return filtered;
  }, [searchQuery, selectedDifficulty, selectedType, completionFilter, sortOrder, progressData, readingTests]);
  const availableQuestionTypes = useMemo(() => [...new Set(readingTests.flatMap((test) => test.passages.flatMap((passage) => passage.questionGroups.flatMap((group) => group.questions.map((question) => question.type)))))].sort(), [readingTests]);

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case "easy":
        return "text-ink-success bg-emerald-500/10 border-emerald-500/30";
      case "medium":
        return "text-ink-brand bg-brand-500/10 border-brand-500/30";
      case "hard":
        return "text-ink-danger bg-rose-500/10 border-rose-500/30";
      default:
        return "text-fg-subtle bg-fg/5 border-fg/10";
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      <PageHeader
        eyebrow="Reading practice"
        icon={BookOpen}
        title="Choose a passage"
        description="Each passage is timed at 20 minutes and mixes question types the way the real Academic Reading test does."
      />

      <section className="relative mb-8 flex flex-col justify-between gap-4 overflow-hidden rounded-[var(--radius-card)] border border-brand-500/25 bg-gradient-to-br from-brand-500/15 via-surface to-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6" aria-labelledby="mock-test-promo">
        <div><p className="text-xs font-bold uppercase tracking-wider text-ink-brand">Full exam simulation</p><h2 id="mock-test-promo" className="mt-1 text-lg font-bold text-fg">Three passages · 40 questions · 60 minutes</h2><p className="mt-1 text-sm text-fg-muted">Practice in a focused, full-screen test layout with a complete result review.</p></div>
        <Link href="/readingmock" className="btn-primary shrink-0">Open reading full mock <ArrowRight size={16} aria-hidden="true" /></Link>
      </section>

      <div className="mb-8 flex flex-wrap gap-3">
        {reviewQueueCount > 0 && (
          <Link href="/review" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-2 text-sm font-semibold text-ink-warning transition hover:bg-amber-400/20">
            <ClipboardList size={17} aria-hidden="true" />
            Review {reviewQueueCount} saved mistake{reviewQueueCount === 1 ? "" : "s"}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        )}
        <Link href="/reading/practice" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-fg/10 bg-fg/[0.03] px-4 py-2 text-sm font-semibold text-fg transition hover:bg-fg/5">
          <Target size={17} aria-hidden="true" />
          Practise by question type
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
        <Link href="/vocabulary" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-fg/10 bg-fg/[0.03] px-4 py-2 text-sm font-semibold text-fg transition hover:bg-fg/5">
          <BookMarked size={17} aria-hidden="true" />
          {vocabularyCount > 0 ? `Vocabulary notebook (${vocabularyCount} ${vocabularyCount === 1 ? "word" : "words"})` : "Vocabulary notebook"}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      {progressLoaded && dailyPassage && (
        <section className="mb-6 rounded-2xl border border-brand-500/20 bg-gradient-to-r from-brand-500/10 to-fg/[0.02] p-5 sm:p-6" aria-labelledby="daily-practice-title">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-brand">
                <CalendarDays size={15} aria-hidden="true" /> Daily practice
                <span className="rounded-full bg-fg/5 px-2 py-1 text-fg-muted">20 minutes</span>
              </div>
              <h2 id="daily-practice-title" className="text-xl font-semibold text-fg">{practiceSummary.todayCompleted ? "Today’s session is complete" : `Today’s passage: ${dailyPassage.title}`}</h2>
              <p className="mt-2 text-sm leading-6 text-fg-muted">
                {practiceSummary.todayCompleted
                  ? "You have completed a passage today. Take a break or review the answers you missed."
                  : "A simple daily session keeps your practice moving. Your weekly total and streak use saved passage attempts."}
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-fg-muted">
                <span>{practiceSummary.weeklySessions} of 7 days practiced this week</span>
                <span className="inline-flex items-center gap-1"><Flame size={15} className="text-ink-warning" aria-hidden="true" /> {practiceSummary.currentStreak > 0 ? `${practiceSummary.currentStreak}-day streak` : "Start your practice streak"}</span>
              </div>
              <p className="mt-2 text-xs text-fg-faint">One missed day is allowed before your streak resets. Counts use saved attempt history.</p>
            </div>
            <Link href={practiceSummary.todayCompleted ? "/statistics" : `/reading/${dailyPassage.slug}`} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600">
              {practiceSummary.todayCompleted ? "View weekly progress" : "Start today’s passage"}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {progressLoaded && questionTypeRecommendation && (
        <section className="mb-8 rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-5" aria-labelledby="skill-focus-title">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="skill-focus-title" className="font-semibold text-fg">Practice your least accurate question type</h2>
              <p className="mt-1 text-sm text-fg-muted">
                {questionTypeRecommendation.skill.type.replace(/-/g, " ")}: {Math.round(questionTypeRecommendation.skill.accuracy * 100)}% across {questionTypeRecommendation.skill.total} saved answers.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              <Link href={`/reading/practice/${questionTypeRecommendation.skill.type}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-2 text-sm font-semibold text-ink-warning hover:bg-amber-300/15">
                Drill 10 {questionTypeRecommendation.skill.type.replace(/-/g, " ")} questions <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href={`/reading/${questionTypeRecommendation.test.slug}`} className="inline-flex min-h-9 items-center gap-1 text-sm text-ink-warning hover:underline">
                Or practise {questionTypeRecommendation.test.title}
              </Link>
            </div>
          </div>
        </section>
      )}

      <section aria-label="Search and filter passages" className="mb-6 rounded-[var(--radius-card)] border border-fg/10 bg-surface p-4 shadow-card">
        <div className="relative">
          <label htmlFor="search-input" className="sr-only">Search passages by title or topic</label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle"
            size={18}
            aria-hidden="true"
          />
          <input
            id="search-input"
            type="search"
            placeholder="Search passages…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-10"
            autoComplete="off"
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { id: "difficulty-select", label: "Difficulty", value: selectedDifficulty, onChange: setSelectedDifficulty, options: [["all", "All levels"], ["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]] },
            { id: "type-filter", label: "Question type", value: selectedType, onChange: setSelectedType, options: [["all", "All question types"], ...availableQuestionTypes.map((type) => [type, type.replace(/-/g, " ")])] },
            { id: "completion-filter", label: "Progress", value: completionFilter, onChange: setCompletionFilter, options: [["all", "All progress"], ["not-started", "Not completed"], ["completed", "Completed"]] },
            { id: "sort-order", label: "Sort", value: sortOrder, onChange: setSortOrder, options: [["recommended", "Recommended order"], ["title", "Title A–Z"], ["shortest", "Shortest passage"], ["questions", "Fewest questions"]] },
          ].map((filter) => (
            <label key={filter.id} htmlFor={filter.id} className="block min-w-0">
              <span className="mb-1 block text-xs font-medium text-fg-subtle">{filter.label}</span>
              <select
                id={filter.id}
                value={filter.value}
                onChange={(event) => filter.onChange(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-fg/15 bg-surface px-3 text-sm capitalize text-fg transition hover:border-fg/25 focus:border-brand-500"
              >
                {filter.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-fg-subtle" aria-live="polite">
          <span>
            Showing {filteredTests.length} of {readingTests.length} passages
          </span>
          {(searchQuery || selectedDifficulty !== "all" || selectedType !== "all" || completionFilter !== "all" || sortOrder !== "recommended") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedDifficulty("all");
                setSelectedType("all");
                setCompletionFilter("all");
                setSortOrder("recommended");
              }}
              className="min-h-9 rounded-full border border-fg/10 bg-fg/5 px-3 py-1 text-sm font-medium text-fg-muted transition hover:bg-fg/10"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {recommendation && !searchQuery && selectedDifficulty === "all" && (
        <section
          aria-labelledby="recommended-practice-title"
          className="mb-8 rounded-2xl border border-brand-400/30 bg-brand-500/10 p-5 sm:p-6"
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink-brand">
            Recommended next step
          </p>
          <h2 id="recommended-practice-title" className="mb-2 text-xl font-bold text-fg">
            {recommendation.test.title}
          </h2>
          <p className="mb-4 max-w-2xl text-sm leading-6 text-fg-muted">
            {recommendation.reason}
          </p>
          <Link
            href={`/reading/${recommendation.test.slug}`}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300"
          >
            {recommendation.action}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      )}

      <p className="mb-4 text-xs leading-5 text-fg-faint">
        All passages are practice content and are not official IELTS material. Difficulty is a rough estimate based on passage length and question-format mix, not an official IELTS level.
      </p>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {filteredTests.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <FileText className="mx-auto mb-4 text-fg-faint" size={48} aria-hidden="true" />
            <p className="text-fg-subtle">
              No passages match your search and filters.
            </p>
          </div>
        ) : (
          filteredTests.map((t) => {
            const passage = t.passages[0];
            const saved = progressData[t.slug];
            const bestScore = Number(saved?.bestScore);
            const lastScore = Number(saved?.lastScore);
            return (
              <Link
                key={t.slug}
                href={`/reading/${t.slug}`}
                className="surface-card group relative flex flex-col overflow-hidden hover:-translate-y-1 hover:border-brand-500/30 hover:shadow-lift"
              >
                <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-brand-500/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
                <div className="relative z-10 flex flex-1 flex-col">
                  <div className="mb-3 flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500/10 text-ink-brand transition-transform duration-300 group-hover:scale-110">
                        <FileText size={20} aria-hidden="true" />
                      </span>
                      {saved?.completed && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-success">
                          <CheckCircle2 size={16} aria-hidden="true" /> Completed
                        </span>
                      )}
                    </div>
                    {t.difficulty && (
                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold uppercase ${getDifficultyColor(t.difficulty)}`}
                        title={t.difficultyRationale}
                      >
                        {t.difficulty}
                      </span>
                    )}
                  </div>
                  <h3 className="mb-2 font-display text-xl font-bold transition-colors group-hover:text-ink-brand">
                    {t.title}
                  </h3>
                  <p className="mb-4 line-clamp-2 flex-1 text-sm leading-6 text-fg-subtle">
                    {t.subtitle}
                  </p>
                  <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-subtle">
                    <span className="flex items-center gap-1 group-hover:text-ink-brand transition-colors">
                      <Clock size={14} aria-hidden="true" /> 20 min
                    </span>
                    <span className="group-hover:text-ink-brand transition-colors">
                      {passage.wordCount} words
                    </span>
                    <span className="group-hover:text-ink-brand transition-colors">
                      {
                        passage.questionGroups.flatMap((g) => g.questions)
                          .length
                      }{" "}
                      questions
                    </span>
                    {saved?.completed && Number.isFinite(bestScore) && (
                      <span className="flex items-center gap-1 text-ink-success">
                        Best: {bestScore.toFixed(0)}%
                      </span>
                    )}
                    {saved?.completed && Number.isFinite(lastScore) && (
                      <span className="group-hover:text-ink-brand transition-colors">
                        Last: {lastScore.toFixed(0)}%
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink-brand group-hover:gap-2 group-hover:text-ink-brand transition-all">
                    {draftData[t.slug]
                      ? `Continue saved test (${draftData[t.slug].answered} answered)`
                      : saved?.completed
                        ? "Practice again"
                        : "Start test"}{" "}
                    <ArrowRight
                      size={16}
                      className="group-hover:translate-x-1 transition-transform"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </main>
  );
}
