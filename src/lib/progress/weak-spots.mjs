import { getDrillType } from "../reading/question-drills.mjs";
import { QUESTION_TYPE_LABELS } from "../reading/question-types.mjs";

export const MIN_TYPE_SAMPLE = 3;

const titleCase = (type) => String(type).split("-").map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word)).join(" ");

export function typeLevel(accuracy) {
  if (accuracy >= 0.8) return { id: "strong", label: "Strong" };
  if (accuracy >= 0.6) return { id: "fair", label: "Getting there" };
  return { id: "weak", label: "Needs work" };
}

function addCounts(totals, type, correct, total, source) {
  if (!type || !(total > 0)) return;
  const entry = totals.get(type) || { type, correct: 0, total: 0, practice: 0, mock: 0 };
  entry.correct += Math.max(0, Math.min(total, Number(correct) || 0));
  entry.total += total;
  entry[source] += total;
  totals.set(type, entry);
}

export function readingTypeStats({ progress = [], mockResults = [] } = {}) {
  const totals = new Map();
  for (const item of Object.values(progress || {})) {
    for (const attempt of Array.isArray(item?.attemptHistory) ? item.attemptHistory : []) {
      for (const result of Array.isArray(attempt?.questionResults) ? attempt.questionResults : []) {
        addCounts(totals, result?.type, result?.correct ? 1 : 0, 1, "practice");
      }
    }
  }
  for (const result of Array.isArray(mockResults) ? mockResults : []) {
    for (const entry of Array.isArray(result?.questionTypes) ? result.questionTypes : []) {
      addCounts(totals, entry?.type, entry?.correct, Number(entry?.total) || 0, "mock");
    }
  }
  return [...totals.values()]
    .map((entry) => {
      const drill = getDrillType(entry.type);
      const accuracy = entry.correct / entry.total;
      return {
        ...entry,
        label: drill?.label || QUESTION_TYPE_LABELS[entry.type] || titleCase(entry.type),
        accuracy,
        enough: entry.total >= MIN_TYPE_SAMPLE,
        level: typeLevel(accuracy),
        drill: drill ? { href: `/reading/practice/${entry.type}`, tip: drill.tip } : null,
      };
    })
    .sort((first, second) => Number(second.enough) - Number(first.enough) || first.accuracy - second.accuracy || second.total - first.total);
}

export function pickFocusType(stats) {
  return (stats || []).find((entry) => entry.enough && entry.drill && entry.accuracy < 0.8) || null;
}
