import { Bot, CheckCircle2, Lightbulb, MapPin, XCircle } from "lucide-react";
import { formatAnswer, isAnswerCorrect } from "@/lib/reading/answer-review";
import { isCompletion, usesOptionBank, usesParagraphLetters } from "@/lib/reading/question-types.mjs";

const chipClass = "inline-block rounded-lg border border-fg/20 bg-fg/10 px-3 py-1.5 text-xs font-semibold text-fg-muted";
const actionClass = "flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-all duration-300";

function optionClass(option, given, correct, answer) {
  if (given === option.key) {
    return correct ? "border-emerald-500 bg-emerald-500/20 text-ink-success" : "border-rose-500 bg-rose-500/20 text-ink-danger";
  }
  return option.key === answer ? "border-emerald-500/50 bg-emerald-500/10 text-ink-success" : "border-fg/15 text-fg-subtle";
}

function GivenAnswer({ question, given, correct, passage }) {
  if (question.type === "short-answer") {
    return <p className="text-sm font-semibold text-fg">{given ? formatAnswer(question, given, passage) : "[No answer]"}</p>;
  }
  if (isCompletion(question.type)) {
    return (
      <p className="text-sm text-fg">
        {question.before} <span className="font-semibold text-fg">{given ? formatAnswer(question, given, passage) : "[No answer]"}</span> {question.after}
      </p>
    );
  }
  if (["true-false-not-given", "yes-no-not-given", "matching-headings"].includes(question.type) || usesOptionBank(question.type) || usesParagraphLetters(question.type)) {
    return given ? <span className={chipClass}>{usesOptionBank(question.type) ? formatAnswer(question, given, passage) : given}</span> : null;
  }
  if (question.type === "multiple-choice" && question.options) {
    return (
      <div className="space-y-1.5">
        {question.options.map((option) => (
          <div key={option.key} className={`rounded-lg border px-3 py-1.5 text-xs ${optionClass(option, given, correct, question.answer)}`}>
            <span className="mr-1 font-semibold">{option.key}.</span>
            {option.text}
          </div>
        ))}
      </div>
    );
  }
  return null;
}

function Explanation({ question, wrong }) {
  return (
    <div className="relative mt-3 animate-fade-in overflow-hidden rounded-xl border border-brand-500/30 bg-gradient-to-br from-brand-500/10 to-brand-500/5 p-4">
      <div className="absolute right-0 top-0 h-20 w-20 rounded-full bg-brand-500/10 blur-2xl" aria-hidden="true" />
      <div className="relative z-10">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-brand">{question.type.replace(/-/g, " ")} · Explanation</p>
        <p className="mb-3 text-sm leading-relaxed text-fg">{question.explanation}</p>
        {wrong && (
          <div className="mb-3 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-ink-danger">
            Your selection does not match the evidence in the passage closely enough. Re-read the relevant sentence and compare the wording before choosing again.
          </div>
        )}
        {question.evidence && (
          <div className="mt-3 rounded-lg border border-fg/10 bg-fg/5 p-3">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-success">Evidence from passage</p>
            <p className="text-xs italic leading-relaxed text-fg-muted">&quot;{question.evidence}&quot;</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AnswerReviewCard({ question, number, given, passage, visible, expanded, hasEvidence, onToggleExplanation, onAskCoach, onShowEvidence }) {
  const correct = isAnswerCorrect(question, given);
  const wrong = Boolean(given) && !correct;
  const unanswered = !given;
  const usesHeadingBank = question.type === "matching-headings" && passage.headingBank?.length > 0;
  const tone = correct ? "border-emerald-500/30 bg-emerald-500/5" : wrong ? "border-rose-500/30 bg-rose-500/5" : "border-fg/10 bg-fg/5";
  const explainLabel = expanded ? "Hide explanation" : correct ? "Why is this correct?" : wrong ? "Why was this wrong?" : "Show explanation";
  const explainTone = expanded
    ? "border-brand-500/50 bg-brand-500/20 text-ink-brand"
    : wrong
      ? "border-rose-500/30 bg-rose-500/10 text-ink-danger hover:bg-rose-500/20"
      : "border-fg/10 bg-fg/5 text-fg-subtle hover:bg-fg/10";

  return (
    <div className={`rounded-xl border p-4 transition-all duration-300 ${tone} ${visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}>
      <div className="mb-3 flex items-start gap-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-fg/10 text-xs font-bold">{number}</span>
        <div className="min-w-0 flex-1">
          <p className="mb-2 text-sm text-fg">{usesHeadingBank ? question.paragraphLabel : question.prompt}</p>
          <GivenAnswer question={question} given={given} correct={correct} passage={passage} />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {correct ? (
            <CheckCircle2 size={20} className="text-ink-success" aria-label="Correct" />
          ) : (
            <XCircle size={20} className={wrong ? "text-ink-danger" : "text-fg-faint"} aria-label={wrong ? "Incorrect" : "Not answered"} />
          )}
        </div>
      </div>

      {(wrong || unanswered) && (
        <div className="mb-3 ml-9">
          <p className="text-xs font-semibold text-ink-success">
            ✓ Correct answer: <span className="text-fg">{formatAnswer(question, question.answer, passage)}</span>
          </p>
        </div>
      )}

      {(question.explanation || question.evidence) && (
        <div className="ml-9">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onToggleExplanation} aria-expanded={expanded} className={`${actionClass} ${explainTone}`}>
              <Lightbulb size={14} className={expanded ? "animate-pulse" : ""} aria-hidden="true" />
              {explainLabel}
            </button>
            <button type="button" onClick={onAskCoach} className={`${actionClass} border-brand-500/30 bg-brand-500/10 text-ink-brand hover:bg-brand-500/20`}>
              <Bot size={14} aria-hidden="true" />
              Ask AI Coach
            </button>
            {hasEvidence && (
              <button type="button" onClick={onShowEvidence} className={`${actionClass} border-amber-400/30 bg-amber-400/10 text-ink-warning hover:bg-amber-400/20`}>
                <MapPin size={14} aria-hidden="true" />
                Show me where
              </button>
            )}
          </div>
          {expanded && <Explanation question={question} wrong={wrong} />}
        </div>
      )}
    </div>
  );
}
