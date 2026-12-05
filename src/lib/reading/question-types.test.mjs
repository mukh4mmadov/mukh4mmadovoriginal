import test from "node:test";
import assert from "node:assert/strict";
import { isAnswerCorrect, formatAnswer } from "./answer-review.js";
import { RENDERED_QUESTION_TYPES, isCompletion, isTextAnswer, usesOptionBank, findGroupOf } from "./question-types.mjs";

test("every rendered type has a label and the families do not overlap", () => {
  assert.equal(RENDERED_QUESTION_TYPES.length, 13);
  assert.ok(isCompletion("summary-completion"));
  assert.ok(!isCompletion("short-answer"));
  assert.ok(isTextAnswer("short-answer"));
  assert.ok(usesOptionBank("matching-features"));
  assert.ok(!usesOptionBank("matching-information"));
});

test("completion and short answer marking ignores case and spacing and accepts alternatives", () => {
  for (const type of ["summary-completion", "note-completion", "table-completion", "flow-chart-completion", "short-answer"]) {
    const question = { type, answer: ["Solar  power", "solar energy"] };
    assert.equal(isAnswerCorrect(question, " solar power "), true);
    assert.equal(isAnswerCorrect(question, "SOLAR ENERGY"), true);
    assert.equal(isAnswerCorrect(question, "wind"), false);
    assert.equal(isAnswerCorrect(question, ""), false);
  }
});

test("matching types need the exact option id or paragraph letter", () => {
  assert.equal(isAnswerCorrect({ type: "matching-information", answer: "C" }, "C"), true);
  assert.equal(isAnswerCorrect({ type: "matching-information", answer: "C" }, "c"), false);
  assert.equal(isAnswerCorrect({ type: "matching-features", answer: "B" }, "B"), true);
  assert.equal(isAnswerCorrect({ type: "matching-sentence-endings", answer: "D" }, "A"), false);
});

test("option bank answers are shown with their text", () => {
  const question = { id: "q1", type: "matching-features", answer: "B" };
  const passage = { questionGroups: [{ optionBank: [{ id: "A", text: "Alpha" }, { id: "B", text: "Beta" }], questions: [question] }] };
  assert.equal(findGroupOf(passage, question).optionBank.length, 2);
  assert.equal(formatAnswer(question, "B", passage), "B. Beta");
  assert.equal(formatAnswer(question, "", passage), "Skipped");
});
