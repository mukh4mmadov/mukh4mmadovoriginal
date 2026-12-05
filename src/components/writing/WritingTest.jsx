"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, PenLine, RotateCcw, Shuffle, Trophy } from "lucide-react";
import writingTasks, { countWords, getWritingTask, WRITING_TASK_RULES } from "@/data/writingTasks";
import { useAuth } from "@/contexts/AuthContext";
import { getAccountUserId } from "@/lib/auth/account";
import { combinedWritingBand, pickWritingTestPair } from "@/lib/writing/writing-feedback.mjs";
import { requestWritingFeedback } from "@/lib/writing/request-feedback";
import { useXpSession } from "@/hooks/useXpSession";
import { saveWritingResultLocally } from "@/lib/writing/writing-history.mjs";
import { makeAttemptUuid } from "@/lib/reading/reading-attempt-outbox.mjs";
import WritingExamScreen from "@/components/writing/WritingExamScreen";
import WritingFeedback from "@/components/writing/WritingFeedback";
import ShareResultButton from "@/components/shared/ShareResultButton";
import { fullMockFor, saveFullMockResult } from "@/lib/mock/full-mock.mjs";

const DRAFT_KEY = "ielts-writing-test-draft-v1";
const DURATION = 60 * 60;
const MIN_WORDS_FOR_FEEDBACK = 50;

function readDraft() {
  try {
    const draft = JSON.parse(window.localStorage.getItem(DRAFT_KEY) || "null");
    const tasks = (draft?.taskSlugs || []).map(getWritingTask);
    return tasks.length === 2 && tasks.every(Boolean) ? { ...draft, tasks } : null;
  } catch {
    return null;
  }
}

const formatBand = (band) => (band == null ? "—" : Number(band).toFixed(1));

export default function WritingTest() {
  const { user, profile, isLoading } = useAuth();
  const accountUserId = getAccountUserId(user, profile, isLoading);
  const [stage, setStage] = useState("intro");
  const [pair, setPair] = useState(null);
  const [savedDraft, setSavedDraft] = useState(null);
  const [initial, setInitial] = useState({ essays: {}, elapsed: 0 });
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [results, setResults] = useState([]);
  const [fullMock, setFullMock] = useState(null);
  const [fullMockDone, setFullMockDone] = useState(false);
  const awardXp = useXpSession("writing_task", pair ? `test:${pair.map((task) => task.slug).join("+")}` : null, stage === "writing");

  useEffect(() => {
    const draft = readDraft();
    const session = fullMockFor(window.localStorage, "writing", window.location.search);
    const mockTasks = session?.writingSlugs.map(getWritingTask);
    if (mockTasks?.length === 2 && mockTasks.every(Boolean)) {
      setFullMock(session);
      const sameTasks = draft && draft.taskSlugs.join() === session.writingSlugs.join();
      setSavedDraft(sameTasks ? draft : null);
      setPair(mockTasks);
      return;
    }
    setSavedDraft(draft);
    setPair(draft?.tasks || pickWritingTestPair(writingTasks));
  }, []);

  const finishFullMock = (result) => {
    if (!fullMock) return;
    saveFullMockResult(window.localStorage, "writing", result);
    setFullMock(null);
    setFullMockDone(true);
  };

  const saveDraft = useCallback(({ essays, elapsed }) => {
    if (!pair) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ taskSlugs: pair.map((task) => task.slug), essays, elapsed, savedAt: Date.now() }));
    } catch {
    }
  }, [pair]);

  const start = (resume) => {
    if (resume && savedDraft) {
      setPair(savedDraft.tasks);
      setInitial({ essays: savedDraft.essays || {}, elapsed: Number(savedDraft.elapsed) || 0 });
    } else {
      setInitial({ essays: {}, elapsed: 0 });
    }
    setError("");
    setStage("writing");
  };

  const submit = async ({ essays, elapsed }) => {
    setStage("marking");
    setError("");
    const marked = [];
    for (const [index, task] of pair.entries()) {
      const essay = essays[task.slug] || "";
      const words = countWords(essay);
      if (words < MIN_WORDS_FOR_FEEDBACK) {
        marked.push({ task, essay, words, skipped: `Part ${index + 1} has ${words} ${words === 1 ? "word" : "words"}, too few to mark (at least ${MIN_WORDS_FOR_FEEDBACK}).` });
        continue;
      }
      setProgress(`Marking Part ${index + 1} of 2… about 20 seconds`);
      try {
        const data = await requestWritingFeedback(task.slug, essay, elapsed);
        const saved = {
          id: data.submission?.id || makeAttemptUuid(),
          taskSlug: task.slug,
          taskNumber: task.task,
          essay,
          wordCount: data.wordCount,
          timeSpentSeconds: elapsed,
          overall: data.feedback.overall,
          feedback: data.feedback,
          createdAt: data.submission?.createdAt || new Date().toISOString(),
        };
        saveWritingResultLocally(window.localStorage, saved);
        marked.push({ task, essay, words, result: saved });
      } catch (cause) {
        marked.push({ task, essay, words, skipped: `Part ${index + 1} could not be marked: ${cause.message}` });
      }
    }
    setProgress("");
    if (marked.every((item) => !item.result)) {
      setError(marked.map((item) => item.skipped).join(" "));
      setInitial({ essays, elapsed });
      setStage("writing");
      return;
    }
    try { window.localStorage.removeItem(DRAFT_KEY); } catch {  }
    const [firstMarked, secondMarked] = marked;
    finishFullMock({
      band: combinedWritingBand(firstMarked?.result?.overall, secondMarked?.result?.overall),
      task1: firstMarked?.result?.overall ?? null,
      task2: secondMarked?.result?.overall ?? null,
    });
    setResults(marked);
    setStage("done");
    void awardXp(null);
    window.scrollTo({ top: 0 });
  };

  if (!pair) return null;

  const fullMockLink = fullMockDone && (
    <div role="status" className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-400/40 bg-brand-500/15 p-4">
      <p className="flex items-center gap-2 text-sm text-fg"><Trophy size={18} className="text-ink-brand" aria-hidden="true" /><span><strong>Full mock finished!</strong> See your overall band.</span></p>
      <Link href="/full-mock" className="btn-primary">See my full mock result <ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
  );

  if (stage === "writing" || stage === "marking") {
    const blockedReason = isLoading
      ? "Checking your account…"
      : !accountUserId
        ? <>Sign in to get AI feedback. Your answers stay saved on this device. <Link href="/login?redirect=%2Fwriting%2Ftest" className="underline">Sign in</Link></>
        : "";
    return (
      <WritingExamScreen
        tasks={pair}
        title={fullMock ? "Full mock · Part 3 of 3: Writing" : "IELTS Academic Writing test"}
        durationSeconds={DURATION}
        initialEssays={initial.essays}
        initialElapsed={initial.elapsed}
        onDraftChange={saveDraft}
        onSubmit={submit}
        submitting={stage === "marking"}
        blockedReason={blockedReason}
        exitLabel="Save & exit"
        exitHref={fullMock ? "/full-mock" : "/writing"}
      >
        {progress && <p role="status" className="exam-toast">{progress}</p>}
        {error && !progress && <p role="alert" className="exam-toast" style={{ borderColor: "var(--exam-flag)" }}>{error}</p>}
      </WritingExamScreen>
    );
  }

  if (stage === "done") {
    const [first, second] = results;
    const overall = combinedWritingBand(first?.result?.overall, second?.result?.overall);
    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {fullMockLink && <div className="-mt-6 mb-6">{fullMockLink}</div>}
        <Link href="/writing" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-fg-subtle hover:text-fg">
          <ArrowLeft size={16} aria-hidden="true" /> Writing practice
        </Link>
        <h1 className="font-display text-3xl font-bold text-fg">Your Writing test result</h1>
        <section className="mt-6 rounded-2xl border border-brand-400/25 bg-brand-500/10 p-6" aria-labelledby="writing-test-band">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-brand">Estimated Writing band</p>
          <p id="writing-test-band" className="mt-1 font-display text-6xl font-bold text-fg">{formatBand(overall)}</p>
          <p className="mt-2 text-sm text-fg-muted">
            {overall == null
              ? "Both parts need feedback for an overall band."
              : `Part 1: ${formatBand(first.result.overall)} · Part 2: ${formatBand(second.result.overall)}. Part 2 counts twice as much as Part 1, as in IELTS.`}
          </p>
          <p className="mt-1 text-xs text-fg-subtle">An AI estimate for practice, not an official IELTS score.</p>
          {overall != null && <div className="mt-4"><ShareResultButton card={{ kind: "IELTS Writing test", band: overall, bandLabel: "Writing band", parts: [{ label: "Task 1", value: formatBand(first.result.overall) }, { label: "Task 2", value: formatBand(second.result.overall) }] }} /></div>}
        </section>
        {results.map((item, index) => (
          <section key={item.task.slug} className="mt-8" aria-labelledby={`writing-test-part-${index}`}>
            <h2 id={`writing-test-part-${index}`} className="mb-3 text-xl font-bold text-fg">Part {index + 1}: {item.task.title}</h2>
            {item.result
              ? <WritingFeedback feedback={item.result.feedback} taskNumber={item.task.task} wordCount={item.result.wordCount} headingId={`writing-feedback-title-${index}`} />
              : <p className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-4 text-sm text-ink-warning">{item.skipped}</p>}
            {item.essay && (
              <details className="mt-3 rounded-xl border border-fg/10 bg-fg/[0.03] p-4">
                <summary className="cursor-pointer text-sm font-medium text-ink-brand">Show your answer ({item.words} words)</summary>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-fg-muted">{item.essay}</p>
              </details>
            )}
          </section>
        ))}
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={() => { setPair(pickWritingTestPair(writingTasks)); setSavedDraft(null); setStage("intro"); }}>
            <RotateCcw size={18} aria-hidden="true" /> Take another Writing test
          </button>
          <Link href="/writing" className="btn-secondary">Practise single tasks</Link>
        </div>
      </main>
    );
  }

  const draftLeft = savedDraft ? Math.max(0, DURATION - (Number(savedDraft.elapsed) || 0)) : 0;
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/writing" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-fg-subtle hover:text-fg">
        <ArrowLeft size={16} aria-hidden="true" /> Writing practice
      </Link>
      <p className="mb-2 eyebrow">{fullMock ? "Full mock · Part 3 of 3" : "Full Writing test"}</p>
      <h1 className="section-title mb-3">IELTS Academic Writing test</h1>
      <p className="section-subtitle mb-6 max-w-2xl">Two tasks in 60 minutes, in the same layout as the computer-delivered exam. When you submit, both tasks get AI feedback and you get an overall Writing band.</p>

      <ul className="mb-6 grid gap-3 sm:grid-cols-3">
        <li className="rounded-xl border border-fg/10 bg-fg/[0.03] p-4 text-sm text-fg-muted"><Clock size={18} className="mb-1 text-ink-brand" aria-hidden="true" /> 60 minutes for both parts</li>
        <li className="rounded-xl border border-fg/10 bg-fg/[0.03] p-4 text-sm text-fg-muted"><PenLine size={18} className="mb-1 text-ink-brand" aria-hidden="true" /> Part 1: at least {WRITING_TASK_RULES[1].minWords} words (about 20 min)</li>
        <li className="rounded-xl border border-fg/10 bg-fg/[0.03] p-4 text-sm text-fg-muted"><PenLine size={18} className="mb-1 text-ink-brand" aria-hidden="true" /> Part 2: at least {WRITING_TASK_RULES[2].minWords} words (about 40 min)</li>
      </ul>

      <section className="surface-card mb-6" aria-labelledby="writing-test-tasks">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="writing-test-tasks" className="text-lg font-bold text-fg">{savedDraft ? "Your unfinished test" : "Your tasks"}</h2>
          {!savedDraft && !fullMock && (
            <button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-fg/10 px-3 text-sm text-fg-muted hover:bg-fg/5" onClick={() => setPair(pickWritingTestPair(writingTasks))}>
              <Shuffle size={15} aria-hidden="true" /> Different tasks
            </button>
          )}
        </div>
        <ol className="space-y-2 text-sm text-fg-muted">
          {pair.map((task, index) => <li key={task.slug}><b className="text-fg">Part {index + 1}</b> · {task.type} · {task.title}</li>)}
        </ol>
      </section>

      {!isLoading && !accountUserId && (
        <p className="mb-4 rounded-xl border border-brand-400/20 bg-brand-500/10 p-4 text-sm text-fg-muted">
          You can write without an account, but AI feedback needs you to <Link href="/login?redirect=%2Fwriting%2Ftest" className="font-semibold text-ink-brand underline">sign in</Link>. Feedback for both parts uses 2 of your 5 daily requests.
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        {savedDraft ? (
          <>
            <button type="button" className="btn-primary" onClick={() => start(true)}>Resume test ({Math.ceil(draftLeft / 60)} minutes left)</button>
            <button type="button" className="btn-secondary" onClick={() => { try { window.localStorage.removeItem(DRAFT_KEY); } catch {  } setSavedDraft(null); if (!fullMock) setPair(pickWritingTestPair(writingTasks)); }}>Start a new test instead</button>
          </>
        ) : (
          <button type="button" className="btn-primary" onClick={() => start(false)}>Start the 60-minute test</button>
        )}
      </div>
    </main>
  );
}
