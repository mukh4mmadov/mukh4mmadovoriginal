"use client";

import { useMemo, useState, useEffect } from "react";
import { ArrowLeft, Bot, Eye, RefreshCcw, RotateCcw, Share2 } from "lucide-react";
import Link from "next/link";
import AIChatPanel from "@/components/ai/AIChatPanel";
import EvidenceViewer from "@/components/reading/EvidenceViewer";
import ResultsSummary, { formatDuration } from "@/components/reading/results/ResultsSummary";
import ReadingReplay from "@/components/reading/results/ReadingReplay";
import AnswerReviewCard from "@/components/reading/results/AnswerReviewCard";
import { addMissedQuestionsToReviewQueue, formatAnswer, getReviewQueue, isAnswerCorrect } from "@/lib/reading/answer-review";
import { renumberInstructions } from "@/lib/reading/question-numbering.mjs";
import { locateEvidence } from "@/lib/reading/evidence-locator.mjs";
import { useAuth } from "@/contexts/AuthContext";
import { isCompletion } from "@/lib/reading/question-types.mjs";
import { getAccountUserId } from "@/lib/auth/account";
import { saveReviewItemsToAccount } from "@/lib/reading/review-queue-account";

const toolbarButton = "rounded-2xl border px-4 py-2 text-sm font-semibold transition";

function buildAIContext(passage, question, answers) {
  return {
    passage: {
      title: passage.title,
      paragraphs: passage.paragraphs.map((p) => ({ label: p.label, text: p.text })),
    },
    question: question
      ? {
          id: question.id,
          type: question.type,
          prompt: question.prompt,
          before: isCompletion(question.type) ? question.before : undefined,
          after: isCompletion(question.type) ? question.after : undefined,
          userAnswer: answers[question.id],
          correctAnswer: question.answer,
          isCorrect: isAnswerCorrect(question, answers[question.id]),
          explanation: question.explanation,
          evidence: question.evidence,
          paragraphLabel: question.type === "matching-headings" && passage.headingBank?.length > 0 ? question.paragraphLabel : undefined,
        }
      : undefined,
  };
}

async function shareReport(report, slug) {
  try {
    if (navigator.share) {
      await navigator.share({ title: "My IELTS Reading practice result", text: report });
      return "Your result was shared.";
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(report);
      return "Result copied. You can paste it into a message.";
    }
  } catch (error) {
    if (error.name === "AbortError") return "";
  }
  try {
    const fileUrl = URL.createObjectURL(new Blob([report], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = fileUrl;
    link.download = `reading-result-${slug}.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
    return "Result downloaded as a text file.";
  } catch {
    return "Could not share or download this result. Please try again.";
  }
}

export default function ReadingTestResults({ passage, answers, onRetry, onRestartIncorrect, onRestartAll, timeSpent = 0, events = [], userId }) {
  const questions = useMemo(() => passage.questionGroups.flatMap((g) => g.questions), [passage]);
  const { user, profile, isLoading } = useAuth();
  const accountUserId = getAccountUserId(user, profile, isLoading);
  const questionNumbers = useMemo(() => new Map(questions.map((question, index) => [question.id, index + 1])), [questions]);
  const [expandedExplanation, setExpandedExplanation] = useState(null);
  const [animateIndex, setAnimateIndex] = useState(0);
  const [reviewMode, setReviewMode] = useState("all");
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [aiPersonality, setAiPersonality] = useState("friendly");
  const [selectedQuestionId, setSelectedQuestionId] = useState(null);
  const [reviewQueueCount, setReviewQueueCount] = useState(0);
  const [reviewQueueMessage, setReviewQueueMessage] = useState("");
  const [missedQuestionsSaved, setMissedQuestionsSaved] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [evidenceQuestionId, setEvidenceQuestionId] = useState(null);
  const evidenceLocations = useMemo(
    () => new Map(questions.map((question) => [question.id, locateEvidence(passage, question)])),
    [passage, questions],
  );
  const evidenceQuestion = evidenceQuestionId ? questions.find((question) => question.id === evidenceQuestionId) : null;
  const selectedQuestion = selectedQuestionId ? questions.find((question) => question.id === selectedQuestionId) : undefined;

  const correctCount = questions.filter((q) => isAnswerCorrect(q, answers[q.id])).length;
  const incorrectCount = questions.filter((q) => answers[q.id] && !isAnswerCorrect(q, answers[q.id])).length;
  const skippedCount = questions.filter((q) => !answers[q.id]).length;
  const missedCount = incorrectCount + skippedCount;

  useEffect(() => {
    setReviewQueueCount(getReviewQueue(userId).length);
  }, [userId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnimateIndex((prev) => {
        if (prev < questions.length - 1) return prev + 1;
        clearInterval(timer);
        return prev;
      });
    }, 50);
    return () => clearInterval(timer);
  }, [questions.length]);

  const openCoach = (questionId) => {
    setSelectedQuestionId(questionId);
    setAiChatOpen(true);
  };

  const saveMissedQuestions = () => {
    const queue = addMissedQuestionsToReviewQueue(passage, answers, userId);
    if (!queue) {
      setReviewQueueMessage("Your review queue could not be saved in this browser. Check available storage and try again.");
      return;
    }
    setReviewQueueCount(queue.length);
    setMissedQuestionsSaved(true);
    setReviewQueueMessage(`${missedCount} missed or skipped question${missedCount === 1 ? "" : "s"} saved to your review queue.`);
    if (accountUserId && accountUserId === userId) {
      const missedIds = new Set(questions.filter((question) => !isAnswerCorrect(question, answers[question.id])).map((question) => `${passage.slug}:${question.id}`));
      saveReviewItemsToAccount(accountUserId, queue.filter((item) => missedIds.has(item.id))).catch((error) => {
        console.warn("Review queue could not be saved to the account:", error);
      });
    }
  };

  const shareResult = async () => {
    const percentage = questions.length > 0 ? (correctCount / questions.length) * 100 : 0;
    const report = [
      `Passage: ${passage.title}`,
      `Date: ${new Date().toLocaleDateString()}`,
      `Score: ${correctCount}/${questions.length} correct`,
      `Skipped: ${skippedCount}`,
      `Percentage: ${percentage.toFixed(0)}%`,
      `Time: ${formatDuration(timeSpent)}`,
      "Practice result only; not an official IELTS score or band.",
    ].join("\n");
    const message = await shareReport(report, passage.slug);
    if (message) setShareMessage(message);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <Link href="/reading" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-fg-subtle transition-colors hover:text-fg">
        <ArrowLeft size={16} aria-hidden="true" />
        All passages
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="mb-1 text-sm text-ink-brand">{passage.subtitle}</p>
          <h1 className="min-w-0 break-words font-display text-2xl font-bold [overflow-wrap:anywhere] sm:text-3xl">{passage.title}</h1>
        </div>
        <button
          type="button"
          onClick={() => openCoach(null)}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-2 text-sm font-medium text-ink-brand transition-colors hover:bg-brand-500/20 sm:self-auto"
        >
          <Bot size={16} aria-hidden="true" />
          Ask the AI Coach
        </button>
      </div>

      <ResultsSummary
        passageTitle={passage.title}
        questions={questions}
        answers={answers}
        counts={{ correct: correctCount, incorrect: incorrectCount, skipped: skippedCount }}
        timeSpent={timeSpent}
      />

      <div className="mb-8 flex flex-wrap gap-3 rounded-3xl border border-fg/10 bg-fg/5 p-4">
        <button type="button" onClick={onRestartAll ?? onRetry} className={`${toolbarButton} border-fg/10 bg-fg/10 text-fg hover:bg-fg/20`}>
          <span className="mr-2 inline-flex" aria-hidden="true">↺</span>
          Restart entire test
        </button>
        {onRestartIncorrect && (
          <button type="button" onClick={onRestartIncorrect} className={`${toolbarButton} border-amber-500/20 bg-amber-500/10 text-ink-warning hover:bg-amber-500/20`}>
            <RotateCcw size={15} className="mr-2 inline" aria-hidden="true" />
            Retry incorrect answers
          </button>
        )}
        <button
          type="button"
          onClick={() => setReviewMode(reviewMode === "all" ? "incorrect" : "all")}
          className={`${toolbarButton} border-brand-500/20 bg-brand-500/10 text-ink-brand hover:bg-brand-500/20`}
        >
          <Eye size={15} className="mr-2 inline" aria-hidden="true" />
          {reviewMode === "incorrect" ? "Review all answers" : "Review incorrect and skipped answers"}
        </button>
        {missedCount > 0 && (
          <button
            type="button"
            onClick={saveMissedQuestions}
            disabled={missedQuestionsSaved}
            className={`${toolbarButton} border-amber-500/20 bg-amber-500/10 text-ink-warning hover:bg-amber-500/20`}
          >
            <RefreshCcw size={15} className="mr-2 inline" aria-hidden="true" />
            {missedQuestionsSaved ? "Saved to review queue" : `Save ${missedCount} for later review`}
          </button>
        )}
        {reviewQueueCount > 0 && (
          <Link href="/review" className={`${toolbarButton} border-brand-500/20 bg-brand-500/10 text-ink-brand hover:bg-brand-500/20`}>
            Open review queue ({reviewQueueCount})
          </Link>
        )}
        <button type="button" onClick={shareResult} className={`${toolbarButton} inline-flex items-center gap-2 border-fg/10 bg-fg/5 text-fg hover:bg-fg/10`}>
          <Share2 size={15} aria-hidden="true" /> Share this result
        </button>
        {shareMessage && <p className="w-full text-sm text-fg-muted" role="status">{shareMessage}</p>}
        {reviewQueueMessage && <p className="w-full text-sm text-fg-muted" role="status">{reviewQueueMessage}</p>}
      </div>

      <ReadingReplay events={events} />

      <div className="space-y-8">
        {passage.questionGroups.map((group, gi) => (
          <div key={gi} className="glass-card">
            <p className="mb-4 text-sm text-fg-subtle">{renumberInstructions(group.instructions, questionNumbers.get(group.questions[0]?.id))}</p>

            {group.questions[0].type === "matching-headings" && passage.headingBank?.length > 0 && (
              <div className="mb-4 rounded-xl border border-fg/10 bg-fg/5 p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-ink-orange">List of headings</p>
                <ul className="space-y-1 text-sm text-fg-muted">
                  {passage.headingBank.map((h) => (
                    <li key={h.id}>
                      <span className="mr-2 font-semibold text-fg">{h.id}.</span>
                      {h.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {group.optionBank?.length > 0 && (
              <div className="mb-4 rounded-xl border border-fg/10 bg-fg/5 p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-ink-orange">List of options</p>
                <ul className="space-y-1 text-sm text-fg-muted">
                  {group.optionBank.map((option) => (
                    <li key={option.id}><span className="mr-2 font-semibold text-fg">{option.id}.</span>{option.text}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-4">
              {group.questions
                .filter((q) => reviewMode !== "incorrect" || !answers[q.id] || !isAnswerCorrect(q, answers[q.id]))
                .map((q) => {
                  const number = questionNumbers.get(q.id) ?? 1;
                  return (
                    <AnswerReviewCard
                      key={q.id}
                      question={q}
                      number={number}
                      given={answers[q.id]}
                      passage={passage}
                      visible={number - 1 <= animateIndex}
                      expanded={expandedExplanation === q.id}
                      hasEvidence={Boolean(evidenceLocations.get(q.id))}
                      onToggleExplanation={() => setExpandedExplanation(expandedExplanation === q.id ? null : q.id)}
                      onAskCoach={() => openCoach(q.id)}
                      onShowEvidence={() => setEvidenceQuestionId(q.id)}
                    />
                  );
                })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex justify-center">
        <button type="button" onClick={onRetry} className="btn-primary">
          Try Again
        </button>
      </div>

      <EvidenceViewer
        passage={passage}
        question={evidenceQuestion}
        questionNumber={evidenceQuestion ? questionNumbers.get(evidenceQuestion.id) : null}
        location={evidenceQuestion ? evidenceLocations.get(evidenceQuestion.id) : null}
        correctAnswer={evidenceQuestion ? formatAnswer(evidenceQuestion, evidenceQuestion.answer, passage) : ""}
        onClose={() => setEvidenceQuestionId(null)}
      />

      <AIChatPanel
        isOpen={aiChatOpen}
        onClose={() => setAiChatOpen(false)}
        context={buildAIContext(passage, selectedQuestion, answers)}
        personality={aiPersonality}
        onPersonalityChange={setAiPersonality}
      />
    </main>
  );
}
