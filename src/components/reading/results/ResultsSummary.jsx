"use client";

import { useMemo } from "react";
import { Clock, Target } from "lucide-react";
import ShareResultButton from "@/components/shared/ShareResultButton";
import { isAnswerCorrect } from "@/lib/reading/answer-review";

export function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

const typeLabel = (type) => type.replace(/-/g, " ");

const SCORE_TILES = [
  { key: "total", label: "Overall Score", box: "border-fg/10 bg-fg/5", labelInk: "text-fg-muted", value: "text-fg" },
  { key: "correct", label: "Correct Answers", box: "border-emerald-500/20 bg-emerald-500/10", labelInk: "text-ink-success", value: "text-ink-success" },
  { key: "incorrect", label: "Incorrect Answers", box: "border-rose-500/20 bg-rose-500/10", labelInk: "text-ink-danger", value: "text-ink-danger" },
  { key: "skipped", label: "Skipped Questions", box: "border-amber-500/20 bg-amber-500/10", labelInk: "text-ink-warning", value: "text-ink-warning" },
];

function useTypeAnalytics(questions, answers) {
  return useMemo(() => {
    const typeStats = {};
    questions.forEach((q) => {
      if (!typeStats[q.type]) typeStats[q.type] = { correct: 0, total: 0 };
      if (!answers[q.id]) return;
      typeStats[q.type].total++;
      if (isAnswerCorrect(q, answers[q.id])) typeStats[q.type].correct++;
    });
    return Object.entries(typeStats)
      .filter(([, stats]) => stats.total > 0)
      .map(([type, stats]) => ({ type, accuracy: (stats.correct / stats.total) * 100, count: stats.total }))
      .sort((a, b) => b.accuracy - a.accuracy);
  }, [questions, answers]);
}

function InsightTile({ tone, title, value, note }) {
  const tones = {
    success: ["border-emerald-500/20 bg-emerald-500/10", "text-ink-success"],
    danger: ["border-rose-500/20 bg-rose-500/10", "text-ink-danger"],
    warning: ["border-amber-500/20 bg-amber-500/10", "text-ink-warning"],
  };
  const [box, ink] = tones[tone];
  return (
    <div className={`rounded-xl border p-4 ${box}`}>
      <p className={`mb-1 text-xs font-semibold uppercase tracking-wider ${ink}`}>{title}</p>
      <p className="text-sm font-medium text-fg">{value}</p>
      <p className={`mt-1 text-xs ${ink}`}>{note}</p>
    </div>
  );
}

export default function ResultsSummary({ passageTitle, questions, answers, counts, timeSpent }) {
  const { correct, incorrect, skipped } = counts;
  const total = questions.length;
  const answered = correct + incorrect;
  const percentage = total > 0 ? (correct / total) * 100 : 0;
  const resultSummary = `You answered ${correct} of ${total} questions correctly${skipped > 0 ? ` and skipped ${skipped}` : ""}.`;
  const tileValues = { total: `${correct} / ${total}`, correct, incorrect, skipped };

  const analyticsByType = useTypeAnalytics(questions, answers);
  const useful = analyticsByType.filter((skill) => skill.count >= 2);
  const strongestSkill = useful[0];
  const weakestSkill = useful.length > 1 ? useful[useful.length - 1] : undefined;
  const avgTimePerQuestion = answered > 0 ? timeSpent / answered : 0;
  const hasUsefulPaceEstimate = answered >= 3 && skipped <= total / 2;

  const suggestion = skipped > total / 2
    ? "You skipped most questions, so there is not enough information to recommend a question type. Try answering more questions next time."
    : !weakestSkill
      ? "Answer a few questions in each type to get a useful recommendation."
      : weakestSkill.accuracy < 70
        ? `Focus on ${typeLabel(weakestSkill.type)} questions to improve your reading accuracy.`
        : "Great job! Try practicing more complex passages to challenge yourself further.";

  return (
    <div className="mb-8 overflow-hidden rounded-3xl border border-fg/10 bg-gradient-to-br from-surface via-surface to-brand-500/10 p-6 shadow-card">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-ink-brand">Practice Results</p>
          <h2 className="font-display text-3xl font-semibold text-fg">Your results</h2>
          <p className="mt-2 text-sm text-fg-muted">Practice result only. This is not an official IELTS score or band.</p>
        </div>
        <ShareResultButton card={{ kind: "IELTS Reading practice", headline: `${correct}/${total}`, progress: total ? correct / total : 0, bandLabel: "correct answers", detail: passageTitle }} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {SCORE_TILES.map((tile) => (
          <div key={tile.key} className={`rounded-2xl border p-4 ${tile.box}`}>
            <p className={`text-[11px] uppercase tracking-[0.24em] ${tile.labelInk}`}>{tile.label}</p>
            <p className={`mt-2 text-3xl font-semibold tabular ${tile.value}`}>{tileValues[tile.key]}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-2xl border border-fg/10 bg-fg/5 p-4">
          <div className="flex items-center gap-2 text-ink-brand">
            <Target size={16} aria-hidden="true" />
            <p className="text-sm font-semibold">Accuracy Percentage</p>
          </div>
          <p className="mt-3 text-4xl font-semibold tabular text-fg">{percentage.toFixed(0)}%</p>
          <p className="mt-2 text-sm text-fg-muted">{resultSummary}</p>
        </div>
        <div className="rounded-2xl border border-fg/10 bg-fg/5 p-4">
          <div className="flex items-center gap-2 text-ink-brand">
            <Clock size={16} aria-hidden="true" />
            <p className="text-sm font-semibold">Time Spent</p>
          </div>
          <p className="mt-3 text-4xl font-semibold tabular text-fg">{formatDuration(timeSpent)}</p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-fg/10 bg-surface p-6 shadow-card">
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-lg bg-brand-500/20 p-2">
            <Target size={20} className="text-ink-brand" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-semibold text-fg">Performance Analytics</h3>
            <p className="text-sm text-fg-subtle">Breakdown by question type</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {analyticsByType.length === 0 && <p className="text-sm text-fg-muted">Answer some questions to see a question-type breakdown.</p>}
          {analyticsByType.map((stat) => (
            <div key={stat.type} className="rounded-xl border border-fg/10 bg-surface/50 p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">{typeLabel(stat.type)}</p>
                <p className="text-lg font-bold text-fg">{stat.accuracy.toFixed(0)}%</p>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-fg/10">
                <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-cyan-400 transition-all duration-500" style={{ width: `${stat.accuracy}%` }} />
              </div>
              <p className="mt-2 text-xs text-fg-muted">{stat.count} question{stat.count !== 1 ? "s" : ""}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <InsightTile
            tone="success"
            title="Strongest Skill"
            value={strongestSkill ? typeLabel(strongestSkill.type) : "Not enough answers yet"}
            note={strongestSkill ? `${strongestSkill.accuracy.toFixed(0)}% accuracy` : "Answer more questions to see a pattern"}
          />
          <InsightTile
            tone="danger"
            title="Weakest Skill"
            value={weakestSkill ? typeLabel(weakestSkill.type) : strongestSkill ? "Only one question type answered" : "Not enough answers yet"}
            note={weakestSkill ? `${weakestSkill.accuracy.toFixed(0)}% accuracy` : "Answer more questions to see a pattern"}
          />
          <InsightTile
            tone="warning"
            title="Avg Time/Answered Question"
            value={answered ? `${Math.round(avgTimePerQuestion)}s` : "—"}
            note={hasUsefulPaceEstimate ? (avgTimePerQuestion < 90 ? "Good pace" : "Improve speed") : "Not enough answers to assess pace"}
          />
        </div>

        <div className="mt-6 rounded-xl border border-brand-500/20 bg-brand-500/10 p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-brand">💡 Suggested Next Practice</p>
          <p className="text-sm text-fg">{suggestion}</p>
        </div>
      </div>
    </div>
  );
}
