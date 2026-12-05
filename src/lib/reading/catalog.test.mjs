import test from "node:test";
import assert from "node:assert/strict";
import { toReadingCatalog } from "./catalog.mjs";

test("reading catalog keeps list fields and drops passage text", () => {
  const source = [{
    slug: "urban-farms",
    title: "Urban Farms",
    subtitle: "Test 1",
    difficulty: "hard",
    difficultyRationale: "Long passage",
    headingBank: [{ id: "i", text: "Heading" }],
    passages: [{
      wordCount: 850,
      paragraphs: [{ label: "A", text: "Long paragraph text" }],
      questionGroups: [
        { instructions: "Choose", questions: [{ id: 1, type: "tfng", prompt: "Prompt", answer: "TRUE" }] },
        { instructions: "Match", questions: [{ id: 2, type: "headings", answer: "i" }, { id: 3, type: "headings", answer: "ii" }] },
      ],
    }],
  }];
  assert.deepEqual(toReadingCatalog(source), [{
    slug: "urban-farms",
    title: "Urban Farms",
    subtitle: "Test 1",
    difficulty: "hard",
    difficultyRationale: "Long passage",
    passages: [{
      wordCount: 850,
      questionGroups: [{ questions: [{ type: "tfng" }] }, { questions: [{ type: "headings" }, { type: "headings" }] }],
    }],
  }]);
});

test("reading catalog fills missing optional fields", () => {
  assert.deepEqual(toReadingCatalog([{ slug: "a", title: "A" }]), [
    { slug: "a", title: "A", subtitle: "", difficulty: "", difficultyRationale: "", passages: [] },
  ]);
  assert.deepEqual(toReadingCatalog(), []);
});
