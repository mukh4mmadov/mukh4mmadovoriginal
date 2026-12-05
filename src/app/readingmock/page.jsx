"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { findFullMockVariant, findFullMockVariants, getMockBand, hasUsedFullMockVariant, MOCK_STORAGE_KEY } from "@/lib/reading/mock-test";
import { isAnswerCorrect, formatAnswer } from "@/lib/reading/answer-review";
import { hasSupabaseConfig } from "@/lib/supabase/lazy";
import { readingMockAttemptsRepository } from "@/lib/supabase/repositories/reading-mock-attempts.repository";
import { useTextHighlight } from "@/hooks/useTextHighlight";
import { useModalAccessibility } from "@/hooks/useModalAccessibility";
import MockExamScreen from "@/components/reading/MockExamScreen";
import MockIntro from "@/components/reading/mock/MockIntro";
import MockResult from "@/components/reading/mock/MockResult";
import { MockConsentDialog, MockRepeatDialog } from "@/components/reading/mock/MockDialogs";
import { toggleFlag } from "@/lib/exam/exam-settings.mjs";
import { fullMockFor, saveFullMockResult } from "@/lib/mock/full-mock.mjs";
import { useXpSession } from "@/hooks/useXpSession";

const DURATION = 60 * 60;
const answerKey = (passage, question) => `${passage.slug}:${question.id}`;
const readSaved = () => {
  try { return JSON.parse(localStorage.getItem(MOCK_STORAGE_KEY) || "null"); } catch { return null; }
};

export default function FullMockPage() {
  const { user, profile, isLoading } = useAuth();
  const accountUserId = !isLoading && user?.id && profile && !profile.is_guest && !user.is_anonymous ? user.id : null;
  const variants = useMemo(() => findFullMockVariants(), []);
  const [selectedVariant, setSelectedVariant] = useState(variants[0] || null);
  const passages = selectedVariant?.passages || null;
  const highlightOne = useTextHighlight(`mock-${passages?.[0]?.slug || "empty"}`);
  const highlightTwo = useTextHighlight(`mock-${passages?.[1]?.slug || "empty"}`);
  const highlightThree = useTextHighlight(`mock-${passages?.[2]?.slug || "empty"}`);
  const highlightStates = [highlightOne, highlightTwo, highlightThree];
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState({});
  const [flags, setFlags] = useState([]);
  const flagsRef = useRef([]);
  const [position, setPosition] = useState(1);
  const positionRef = useRef(1);
  const [remaining, setRemaining] = useState(DURATION);
  const [result, setResult] = useState(null);
  const awardXp = useXpSession("reading_mock", selectedVariant?.id || "reading-mock", started && !result);
  const [showConsent, setShowConsent] = useState(false);
  const [showRepeatConfirm, setShowRepeatConfirm] = useState(false);
  const [resumeAfterConsent, setResumeAfterConsent] = useState(false);
  const [startError, setStartError] = useState("");
  const [focusWarning, setFocusWarning] = useState(false);
  const finishedRef = useRef(false);
  const finishRef = useRef(null);
  const [saved, setSaved] = useState(null);
  const [cloudResults, setCloudResults] = useState([]);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [cloudOwner, setCloudOwner] = useState(undefined);
  const [cloudMessage, setCloudMessage] = useState("");
  const [cloudSaving, setCloudSaving] = useState(false);
  const [fullMock, setFullMock] = useState(null);
  const [fullMockDone, setFullMockDone] = useState(false);
  const fullMockRef = useRef(null);
  const autoPickedRef = useRef(false);
  const startedAtRef = useRef(0);
  const deadlineRef = useRef(0);
  const answersRef = useRef({});
  const repeatDialogRef = useModalAccessibility(showRepeatConfirm, () => setShowRepeatConfirm(false));
  const consentDialogRef = useModalAccessibility(showConsent, () => setShowConsent(false));

  useEffect(() => {
    const record = readSaved();
    setSaved(record);
    const savedVariant = record?.draft
      ? findFullMockVariant(record.draft.variantId, variants, record.draft.mockVersion || 1) || variants[0]
      : variants[0];
    if (savedVariant) setSelectedVariant(savedVariant);
  }, [variants]);

  useEffect(() => {
    const session = fullMockFor(window.localStorage, "reading", window.location.search);
    if (!session) return;
    fullMockRef.current = session;
    setFullMock(session);
    const variant = variants.find((item) => item.id === session.readingVariantId);
    if (variant) setSelectedVariant(variant);
  }, [variants]);

  useEffect(() => {
    if (autoPickedRef.current || isLoading || cloudOwner !== (accountUserId || null)) return;
    autoPickedRef.current = true;
    if (fullMockFor(window.localStorage, "reading", window.location.search)) return;
    const record = readSaved();
    if (record?.draft) return;
    const attempts = [...cloudResults, ...(record?.results || [])];
    const fresh = variants.filter((variant) => !hasUsedFullMockVariant(variant, attempts));
    const pool = fresh.length ? fresh : variants;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) setSelectedVariant(pick);
  }, [isLoading, accountUserId, cloudOwner, cloudResults, variants]);

  useEffect(() => {
    const record = readSaved();
    if (!record?.draft || record.draft.deadline > Date.now()) return;
    const session = fullMockFor(window.localStorage, "reading", window.location.search);
    if (session && record.draft.variantId !== session.readingVariantId) return;
    const expiredAnswers = record.draft.answers || {};
    answersRef.current = expiredAnswers;
    setAnswers(expiredAnswers);
    deadlineRef.current = record.draft.deadline;
    startedAtRef.current = record.draft.startedAt || record.draft.deadline - DURATION * 1000;
    setRemaining(0);
    setFocusWarning(true);
    setStarted(true);
  }, []);

  useEffect(() => {
    let active = true;
    if (!accountUserId || !hasSupabaseConfig) { setCloudLoaded(true); setCloudOwner(accountUserId || null); return; }
    readingMockAttemptsRepository.listForUser(accountUserId).then((history) => {
      if (!active) return;
      setCloudResults(Array.isArray(history) ? history : []);
      setCloudLoaded(true);
      setCloudOwner(accountUserId);
    }).catch(() => { if (active) { setCloudResults([]); setCloudLoaded(true); setCloudOwner(accountUserId); setCloudMessage("Cloud mock history could not be loaded. You can retry after checking your connection."); } });
    return () => { active = false; };
  }, [accountUserId]);

  useEffect(() => {
    if (!started || result) return;
    document.body.classList.add("ielts-mock-active");
    const sync = () => {
      const next = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setRemaining(next);
      if (next <= 0) finishRef.current?.(true);
    };
    const onVisibility = () => {
      if (document.hidden) {
        setFocusWarning(true);
      } else sync();
    };
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const onPageHide = () => {
      if (finishedRef.current) return;
      try {
        const current = readSaved() || {};
        current.draft = { answers: answersRef.current, flags: flagsRef.current, position: positionRef.current, deadline: deadlineRef.current, startedAt: startedAtRef.current, exitAttemptAt: null, variantId: selectedVariant?.id, mockVersion: 2 };
        localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(current));
      } catch {  }
    };
    const timer = window.setInterval(sync, 1000);
    window.addEventListener("focus", sync);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", sync);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibility);
      document.body.classList.remove("ielts-mock-active");
    };
  }, [started, result, selectedVariant]);

  useEffect(() => {
    if (!started || result) return;
    try {
      const current = readSaved() || {};
      const next = { ...current, draft: { answers, flags, position, deadline: deadlineRef.current, startedAt: startedAtRef.current, exitAttemptAt: null, variantId: selectedVariant?.id, mockVersion: 2 } };
      localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(next));
      setSaved(next);
    } catch {  }
  }, [started, result, answers, flags, position, remaining, selectedVariant?.id]);

  const questions = useMemo(() => passages?.flatMap((passage, passageIndex) => passage.questionGroups.flatMap((group) => group.questions.map((question) => ({ passage, passageIndex, group, question, key: answerKey(passage, question) })))) || [], [passages]);

  const handlePosition = useCallback((number) => {
    positionRef.current = number;
    setPosition(number);
  }, []);

  function handleToggleFlag(number) {
    setFlags((current) => {
      const next = toggleFlag(current, number);
      flagsRef.current = next;
      return next;
    });
  }

  const setAnswer = useCallback((key, value) => {
    setAnswers((current) => {
      const next = { ...current, [key]: value };
      answersRef.current = next;
      return next;
    });
  }, []);

  async function begin(restore = false) {
    setStartError("");
    const prior = restore ? readSaved() : null;
    const currentAnswers = prior?.draft?.answers || {};
    setAnswers(currentAnswers);
    answersRef.current = currentAnswers;
    const currentFlags = Array.isArray(prior?.draft?.flags) ? prior.draft.flags : [];
    setFlags(currentFlags);
    flagsRef.current = currentFlags;
    const currentPosition = Number.isInteger(prior?.draft?.position) ? prior.draft.position : 1;
    setPosition(currentPosition);
    positionRef.current = currentPosition;
    const left = prior?.draft?.deadline ? Math.max(0, Math.ceil((prior.draft.deadline - Date.now()) / 1000)) : DURATION;
    setRemaining(left);
    deadlineRef.current = Date.now() + left * 1000;
    startedAtRef.current = prior?.draft?.startedAt || (Date.now() - (DURATION - left) * 1000);
    setStarted(true);
    setResult(null);
    finishedRef.current = false;
    setFocusWarning(false);
  }

  useEffect(() => { finishRef.current = finish; });

  async function finish(autoSubmit = false, autoSubmitReason = null) {
    if (!started || finishedRef.current || !passages) return;
    finishedRef.current = true;
    const finalAnswers = answersRef.current;
    const checkedQuestions = questions.map(({ passage, passageIndex, group, question, key }, index) => ({
      number: index + 1,
      passageNumber: passageIndex + 1,
      passageTitle: passage.title,
      passage,
      groupInstructions: group.instructions,
      question,
      userAnswer: finalAnswers[key] ?? "",
      correct: isAnswerCorrect(question, finalAnswers[key]),
    }));
    const score = checkedQuestions.filter((item) => item.correct).length;
    void awardXp(questions.length ? (score / questions.length) * 100 : 0);
    const sections = passages.map((passage, index) => {
      const sectionQuestions = checkedQuestions.filter((item) => item.passageNumber === index + 1);
      return { title: passage.title, difficulty: passage.difficulty || ["easy", "medium", "hard"][index], correct: sectionQuestions.filter((item) => item.correct).length, total: sectionQuestions.length, answered: sectionQuestions.filter((item) => item.userAnswer !== "").length };
    });
    const endedAt = Date.now();
    const elapsedSeconds = DURATION - Math.max(0, Math.ceil((deadlineRef.current - endedAt) / 1000));
    const typeMap = new Map();
    checkedQuestions.forEach((item) => {
      const stats = typeMap.get(item.question.type) || { type: item.question.type, correct: 0, wrong: 0, skipped: 0, total: 0 };
      stats.total += 1;
      if (!item.userAnswer) stats.skipped += 1;
      else if (item.correct) stats.correct += 1;
      else stats.wrong += 1;
      typeMap.set(item.question.type, stats);
    });
    const history = {
      id: crypto.randomUUID(),
      variantId: selectedVariant?.id,
      passageTitles: passages.map((passage) => passage.title),
      completedAt: new Date().toISOString(),
      rawScore: score,
      total: questions.length,
      band: getMockBand(score),
      elapsedSeconds,
      autoSubmitted: autoSubmit,
      autoSubmitReason: autoSubmitReason || null,
      sections,
      questionTypes: [...typeMap.values()],
      answers: checkedQuestions.map(({ number, passageNumber, passageTitle, question, userAnswer, correct }) => ({
        number,
        passageNumber,
        passageTitle,
        questionId: question.id,
        type: question.type,
        prompt: question.prompt || question.paragraphLabel || `${question.before || ""} ___ ${question.after || ""}`,
        userAnswer: formatAnswer(question, userAnswer, passages[passageNumber - 1]),
        correctAnswer: formatAnswer(question, question.answer, passages[passageNumber - 1]),
        explanation: question.explanation || "",
        correct,
      })),
    };
    try {
      const previous = readSaved();
      const results = [...(previous?.results || []), history].slice(-20);
      localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify({ results, draft: null }));
      setSaved({ results, draft: null });
      if (accountUserId && hasSupabaseConfig) void saveToAccount(accountUserId, [history]);
    } catch {  }
    if (fullMockRef.current) {
      saveFullMockResult(window.localStorage, "reading", { score, total: questions.length, band: history.band, variantId: selectedVariant?.id });
      fullMockRef.current = null;
      setFullMock(null);
      setFullMockDone(true);
    }
    setResult(history);
    setStarted(false);
    document.body.classList.remove("ielts-mock-active");
  }

  async function saveToAccount(userId, localResults) {
    if (!hasSupabaseConfig) { setCloudMessage("Cloud sync is not configured. Your results are still saved in this browser."); return; }
    setCloudSaving(true);
    setCloudMessage("");
    try {
      const remote = await readingMockAttemptsRepository.listForUser(userId);
      const merged = new Map([...remote, ...localResults].filter((item) => item?.id).map((item) => [item.id, item]));
      const results = [...merged.values()].sort((a,b)=>String(a.completedAt).localeCompare(String(b.completedAt))).slice(-20);
      const stored = await readingMockAttemptsRepository.upsertMany(userId, results);
      setCloudResults(stored.length ? stored : results);
      setCloudMessage("Mock history is saved to your account and will be available on your other signed-in devices.");
    } catch { setCloudMessage("Mock history could not be synced yet. Your browser copy is still saved; try again when online."); }
    finally { setCloudSaving(false); }
  }

  const startFresh = () => {
    setAnswers({}); answersRef.current = {}; setFlags([]); flagsRef.current = []; setResult(null);
    try {
      const current = readSaved() || {};
      current.draft = null;
      localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(current));
      setSaved(current);
    } catch {}
    setResumeAfterConsent(false);
    setStartError("");
    setShowConsent(false);
  };
  const acceptMockRules = async () => {
    setShowConsent(false);
    await begin(resumeAfterConsent);
  };
  const savedDraft = Boolean(saved?.draft?.deadline && saved.draft.deadline > Date.now() && (!fullMock || saved.draft.variantId === fullMock.readingVariantId));
  const localResults = saved?.results || [];
  const historyForDisplay = [...new Map([...cloudResults, ...localResults].filter((item) => item?.id).map((item) => [item.id, item])).values()].sort((a,b)=>String(b.completedAt).localeCompare(String(a.completedAt)));
  const cloudImportNeeded = localResults.some((item) => !cloudResults.some((cloudItem) => cloudItem.id === item.id));
  const unusedVariants = variants.filter((variant) => !hasUsedFullMockVariant(variant, historyForDisplay));
  const selectedMockNumber = Math.max(1, variants.findIndex((variant) => variant.id === selectedVariant?.id) + 1);

  async function requestMockStart(restore = false) {
    setResumeAfterConsent(restore);
    setStartError("");
    if (restore) {
      const savedVariant = findFullMockVariant(saved?.draft?.variantId, variants, saved?.draft?.mockVersion || 1);
      if (savedVariant) setSelectedVariant(savedVariant);
    }
    let attempts = historyForDisplay;
    if (accountUserId && !cloudLoaded) {
      try {
        const remote = await readingMockAttemptsRepository.listForUser(accountUserId);
        setCloudResults(remote);
        setCloudLoaded(true);
        attempts = [...remote, ...localResults];
      } catch {
        setCloudMessage("Could not check your account history. Reconnect and retry if you want to check for a previously used mock.");
        setStartError("Your account mock history could not be checked. Reconnect and retry before starting.");
        return;
      }
    }
    if (!restore && hasUsedFullMockVariant(selectedVariant, attempts)) {
      setShowRepeatConfirm(true);
      return;
    }
    setShowConsent(true);
  }

  function switchToMockSelection() {
    setShowRepeatConfirm(false);
    setResumeAfterConsent(false);
    if (unusedVariants.length) setSelectedVariant(unusedVariants[Math.floor(Math.random() * unusedVariants.length)]);
  }

  if (showRepeatConfirm) {
    return (
      <MockRepeatDialog
        dialogRef={repeatDialogRef}
        unusedCount={unusedVariants.length}
        variantCount={variants.length}
        onChooseAnother={switchToMockSelection}
        onRepeat={() => {
          setShowRepeatConfirm(false);
          setShowConsent(true);
        }}
      />
    );
  }

  if (!passages) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-fg">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Mock test is being prepared</h1>
        <p className="mt-3 text-fg-muted">The passage library does not currently contain an easy, medium and hard combination with exactly 40 questions. No incomplete mock has been published.</p>
        <Link href="/reading" className="mt-6 inline-flex text-ink-brand underline">Back to passages</Link>
      </main>
    );
  }

  if (result) return <MockResult result={result} passages={passages} fullMockDone={fullMockDone} onStartFresh={startFresh} />;

  if (!started) {
    return (
      <MockIntro
        fullMock={fullMock}
        variants={variants}
        selectedVariant={selectedVariant}
        onSelectVariant={setSelectedVariant}
        passages={passages}
        history={historyForDisplay}
        selectedMockNumber={selectedMockNumber}
        startError={startError}
        savedDraft={savedDraft}
        onStart={(restore) => void requestMockStart(restore)}
        accountUserId={accountUserId}
        cloud={{ loaded: cloudLoaded, importNeeded: cloudImportNeeded, saving: cloudSaving, message: cloudMessage }}
        onSync={() => void saveToAccount(accountUserId, localResults)}
        onOpenResult={setResult}
      >
        {showConsent && <MockConsentDialog dialogRef={consentDialogRef} onDecline={() => setShowConsent(false)} onAccept={() => void acceptMockRules()} />}
      </MockIntro>
    );
  }

  function exitMock() {
    setStarted(false);
    setFocusWarning(false);
    window.scrollTo({ top: 0 });
  }

  return (
    <MockExamScreen
      passages={passages}
      questions={questions}
      answers={answers}
      onAnswer={setAnswer}
      remaining={remaining}
      highlightStates={highlightStates}
      flags={flags}
      onToggleFlag={handleToggleFlag}
      focusWarning={focusWarning}
      onExit={exitMock}
      initialCurrent={position}
      onCurrentChange={handlePosition}
      onSubmit={() => void finish(false)}
    />
  );
}
