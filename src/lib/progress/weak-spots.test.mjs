import assert from "node:assert/strict";
import test from "node:test";
import { pickFocusType, readingTypeStats, typeLevel } from "./weak-spots.mjs";

const practiceAttempt = (results) => ({ attemptHistory: [{ questionResults: results }] });

test("practice answers and mock results add up per question type", () => {
  const stats = readingTypeStats({
    progress: [
      practiceAttempt([
        { type: "true-false-not-given", correct: true },
        { type: "true-false-not-given", correct: false },
        { type: "matching-headings", correct: true },
      ]),
    ],
    mockResults: [
      { questionTypes: [{ type: "true-false-not-given", correct: 1, wrong: 2, skipped: 1, total: 4 }, { type: "matching-headings", correct: 2, total: 2 }] },
    ],
  });
  const tfng = stats.find((entry) => entry.type === "true-false-not-given");
  assert.deepEqual([tfng.correct, tfng.total, tfng.practice, tfng.mock], [2, 6, 2, 4]);
  assert.equal(tfng.label, "True / False / Not Given");
  assert.equal(tfng.drill.href, "/reading/practice/true-false-not-given");
  assert.equal(stats[0].type, "true-false-not-given");
  assert.equal(stats[1].type, "matching-headings");
  assert.equal(stats[1].level.id, "strong");
});

test("types with too few answers sort last and are never the focus", () => {
  const stats = readingTypeStats({
    progress: [practiceAttempt([
      { type: "sentence-completion", correct: false },
      { type: "multiple-choice", correct: true },
      { type: "multiple-choice", correct: false },
      { type: "multiple-choice", correct: true },
    ])],
  });
  assert.equal(stats[0].type, "multiple-choice");
  assert.equal(stats[1].enough, false);
  assert.equal(pickFocusType(stats).type, "multiple-choice");
});

test("no focus when every type is strong, and bad input is ignored", () => {
  const stats = readingTypeStats({
    progress: { a: null, b: { attemptHistory: "x" } },
    mockResults: [{ questionTypes: [{ type: "matching-headings", correct: 9, total: 10 }, { type: "", total: 3 }, { type: "x", total: 0 }] }, null],
  });
  assert.equal(stats.length, 1);
  assert.equal(pickFocusType(stats), null);
  assert.equal(readingTypeStats().length, 0);
  assert.equal(readingTypeStats({ mockResults: [{ questionTypes: [{ type: "diagram-label", correct: 0, total: 3 }] }] })[0].label, "Diagram Label");
});

test("levels", () => {
  assert.equal(typeLevel(0.8).id, "strong");
  assert.equal(typeLevel(0.6).id, "fair");
  assert.equal(typeLevel(0.59).id, "weak");
});
