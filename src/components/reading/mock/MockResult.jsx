"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import EvidenceViewer from "@/components/reading/EvidenceViewer";
import ShareResultButton from "@/components/shared/ShareResultButton";
import { getMockBand } from "@/lib/reading/mock-test";
import { locateEvidence } from "@/lib/reading/evidence-locator.mjs";

const isSkipped = (item) => !item.userAnswer || item.userAnswer === "Skipped";

function findEvidence(passages, item) {
  const passage = passages[item.passageNumber - 1];
  const question = passage?.questionGroups.flatMap((group) => group.questions).find((candidate) => candidate.id === item.questionId);
  const location = question ? locateEvidence(passage, question) : null;
  return location ? { passage, question, location, number: item.number, correctAnswer: item.correctAnswer } : null;
}

function ReviewItem({ item, evidence, onShowEvidence }) {
  const status = item.correct ? ["Correct", "text-ink-success"] : isSkipped(item) ? ["Skipped", "text-ink-warning"] : ["Incorrect", "text-ink-danger"];
  return (
    <article className="rounded-xl border border-fg/10 p-4">
      <div className="flex flex-wrap justify-between gap-2">
        <p className="font-semibold">Q{item.number} · Passage {item.passageNumber}: {item.prompt}</p>
        <span className={status[1]}>{status[0]}</span>
      </div>
      <p className="mt-2 text-sm text-fg-muted">Your answer: {item.userAnswer || "Not answered"} · Correct answer: {item.correctAnswer}</p>
      {item.explanation && <p className="mt-2 text-sm text-fg-subtle">{item.explanation}</p>}
      {evidence && (
        <button type="button" onClick={() => onShowEvidence(evidence)} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 text-xs font-semibold text-ink-warning hover:bg-amber-400/20">
          <MapPin size={14} aria-hidden="true" />
          Show me where
        </button>
      )}
    </article>
  );
}

export default function MockResult({ result, passages, fullMockDone, onStartFresh }) {
  const [evidenceItem, setEvidenceItem] = useState(null);
  const resultBand = getMockBand(Number(result.rawScore));
  const skippedCount = Math.max(0, Number(result.total || result.answers?.length || 40) - (result.answers || []).filter((item) => !isSkipped(item)).length);
  const elapsed = `${Math.floor(result.elapsedSeconds / 60)}:${String(result.elapsedSeconds % 60).padStart(2, "0")}`;

  return (
    <main className="mock-experience min-h-screen bg-canvas px-4 py-10 text-fg sm:px-6">
      {fullMockDone ? (
        <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-400/40 bg-brand-500/15 p-4">
          <p className="text-sm text-fg"><strong>Full mock · Reading done.</strong> Next: Part 3, Writing (60 minutes).</p>
          <Link href="/writing/test?fullmock=1" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-500 px-5 text-sm font-bold text-white hover:bg-brand-600">
            Continue to Writing <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <Link href="/reading" className="inline-flex items-center gap-2 text-sm text-ink-brand">
          <ArrowLeft size={16} aria-hidden="true" />Back to practice
        </Link>
      )}

      <section className="mt-6 rounded-3xl border border-fg/10 bg-surface p-6 sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-ink-brand">Full Reading Mock · Practice result, not an official IELTS score</p>
          <ShareResultButton card={{ kind: "IELTS Reading mock", band: resultBand, bandLabel: "Reading band", detail: `${result.rawScore}/40 correct` }} />
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-6">
          <div>
            <h1 className="text-5xl font-black tabular">{result.rawScore}<span className="text-2xl text-fg-subtle">/40</span></h1>
            <p className="mt-2 text-fg-muted">Correct answers</p>
          </div>
          <div>
            <p className="text-4xl font-bold">{resultBand == null ? "Band estimate unavailable" : `Band ${Number(resultBand).toFixed(1)}`}</p>
            <p className="mt-2 text-fg-subtle">{resultBand == null ? "No supported band estimate for this score" : "Approximate Academic Reading conversion"}</p>
          </div>
          <div>
            <p className="text-2xl font-bold tabular">{skippedCount}</p>
            <p className="mt-2 text-fg-subtle">Skipped</p>
          </div>
          <div>
            <p className="text-2xl font-bold tabular">{elapsed}</p>
            <p className="mt-2 text-fg-subtle">Time used</p>
          </div>
        </div>

        <p className="mt-5 rounded-xl bg-amber-300/10 p-4 text-sm text-ink-warning">This conversion is approximate practice guidance. It is not an official IELTS result; official band boundaries can vary by test.</p>
        {result.autoSubmitted && <p role="status" className="mt-3 rounded-xl bg-amber-300/10 p-4 text-sm text-ink-warning">This mock was submitted automatically.</p>}

        <h2 className="mt-8 text-xl font-bold">Section analysis</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {result.sections.map((section) => (
            <article key={section.title} className="rounded-xl border border-fg/10 p-4">
              <p className="text-xs uppercase text-fg-subtle">{section.difficulty} · {section.answered}/{section.total} answered</p>
              <h3 className="mt-2 font-semibold">{section.title}</h3>
              <p className="mt-3 text-2xl font-bold">{section.correct}/{section.total}</p>
            </article>
          ))}
        </div>

        <h2 className="mt-8 text-xl font-bold">Question-type analysis</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {result.questionTypes.map((item) => (
            <article key={item.type} className="rounded-xl border border-fg/10 p-4">
              <h3 className="font-semibold capitalize">{item.type.replace(/-/g, " ")}</h3>
              <p className="mt-2 text-sm text-fg-muted">{item.correct}/{item.total} correct · {item.wrong} incorrect · {item.skipped} skipped</p>
              {item.total - item.skipped > 0 && (
                <p className="mt-1 text-xs text-fg-subtle">Accuracy among answered: {Math.round((item.correct / (item.total - item.skipped)) * 100)}%</p>
              )}
            </article>
          ))}
        </div>

        <h2 className="mt-8 text-xl font-bold">Question review</h2>
        <div className="mt-3 space-y-3">
          {result.answers.map((item) => (
            <ReviewItem key={`${item.passageNumber}-${item.number}`} item={item} evidence={findEvidence(passages, item)} onShowEvidence={setEvidenceItem} />
          ))}
        </div>

        <EvidenceViewer
          passage={evidenceItem?.passage}
          question={evidenceItem?.question}
          questionNumber={evidenceItem?.number}
          location={evidenceItem?.location}
          correctAnswer={evidenceItem?.correctAnswer}
          onClose={() => setEvidenceItem(null)}
        />

        <p className="mt-5 text-sm text-fg-subtle">Variant passages: {(result.passageTitles || []).join(" · ")}</p>
        <button type="button" onClick={onStartFresh} className="mt-8 min-h-12 rounded-xl bg-brand-500 px-5 font-semibold text-white hover:bg-brand-600">
          Start another mock
        </button>
      </section>
    </main>
  );
}
