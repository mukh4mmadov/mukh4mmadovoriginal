import assert from "node:assert/strict";
import test from "node:test";
import { parseDetailedFeedback, parseWritingFeedback } from "./writing-feedback.mjs";

const criterion = (band) => ({ band, comment: "A detailed comment. ".repeat(60) });
const detailedJson = {
  summary: "Clear essay.",
  criteria: { task: criterion(6.5), coherence: criterion(6), lexical: criterion(6), grammar: criterion(5.5) },
  strengths: ["a", "b", "c", "d", "e", "f"],
  improvements: ["x"],
  corrections: Array.from({ length: 45 }, (_, index) => ({ original: `error ${index}`, improved: `fix ${index}`, reason: "r" })),
  rewrite: "First paragraph\nstill first.\n\n\nSecond   paragraph.",
  studyPlan: ["1. Plan", "2. Linkers", "3. Articles", "4. Extra"],
};

test("detailed feedback keeps more detail, the rewrite and the study plan", () => {
  const feedback = parseDetailedFeedback("```json\n" + JSON.stringify(detailedJson) + "\n```");
  assert.equal(feedback.detailed, true);
  assert.equal(feedback.overall, 6);
  assert.equal(feedback.corrections.length, 40);
  assert.equal(feedback.strengths.length, 5);
  assert.ok(feedback.comments.task.length > 700 && feedback.comments.task.length <= 1600);
  assert.equal(feedback.rewrite, "First paragraph still first.\n\nSecond paragraph.");
  assert.deepEqual(feedback.studyPlan, ["1. Plan", "2. Linkers", "3. Articles"]);
});

test("detailed feedback needs valid bands, like the short check", () => {
  assert.equal(parseDetailedFeedback("not json"), null);
  assert.equal(parseDetailedFeedback(JSON.stringify({ ...detailedJson, criteria: { task: criterion(6) } })), null);
  assert.equal(parseWritingFeedback(JSON.stringify(detailedJson)).corrections.length, 5);
});
