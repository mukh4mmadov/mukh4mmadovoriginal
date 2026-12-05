import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { cleanQuestionHtml, extractListeningTest, extractListeningTranscript, listPartImages } from "./extract-listening.mjs";

const dataDir = new URL("../../../public/listening/data/", import.meta.url);

for (const file of readdirSync(dataDir).filter((name) => name.endsWith(".gz"))) {
  test(`${file}: four parts and an answer for all 40 questions`, () => {
    const html = gunzipSync(readFileSync(new URL(file, dataDir))).toString("utf8");
    const data = extractListeningTest(html);
    assert.ok(data, "format recognised");
    assert.deepEqual(data.parts.map((part) => part.number), [1, 2, 3, 4]);
    const numbers = Object.keys(data.questions).map(Number).sort((a, b) => a - b);
    assert.deepEqual(numbers, Array.from({ length: 40 }, (_, index) => index + 1));
    for (const [number, question] of Object.entries(data.questions)) {
      assert.ok(question.answers.length > 0, `question ${number} has an answer`);
      assert.ok(question.part >= 1 && question.part <= 4);
    }
    for (const part of data.parts) {
      assert.doesNotMatch(part.html, /<script|\son[a-z]+=|display\s*:\s*none/i);
    }
  });
}

test("cleaning removes scripts, handlers and hidden styles", () => {
  assert.equal(
    cleanQuestionHtml('<div style="display:none;" onclick="x()"><script>alert(1)</script><a href="javascript:x">a</a></div>'),
    '<div><a href="x">a</a></div>',
  );
  assert.equal(extractListeningTest("<html>nothing</html>"), null);
});

test("embedded pictures can be served as separate files", () => {
  const html = gunzipSync(readFileSync(new URL("campus-art-business.gz", dataDir))).toString("utf8");
  const images = listPartImages(extractListeningTest(html).parts);
  assert.ok(images.length >= 1 && images.every((image) => image.mime.startsWith("image/")));
  const linked = extractListeningTest(html, { imageSrc: (index) => `/img/${index}` });
  assert.doesNotMatch(linked.parts.map((part) => part.html).join(""), /data:image/);
  assert.match(linked.parts.map((part) => part.html).join(""), /src="\/img\/0"/);
});

test("transcripts are read as plain text lines for each part", () => {
  const found = {};
  for (const file of readdirSync(dataDir).filter((name) => name.endsWith(".gz"))) {
    const parts = extractListeningTranscript(gunzipSync(readFileSync(new URL(file, dataDir))).toString("utf8"));
    found[file] = parts;
    if (!parts) continue;
    assert.deepEqual(parts.map((part) => part.part), [1, 2, 3, 4]);
    for (const line of parts.flatMap((part) => part.lines)) {
      assert.ok(line.segments.length > 0);
      for (const segment of line.segments) assert.doesNotMatch(segment.text, /<|&[a-z#0-9]+;/i);
    }
  }
  assert.equal(found["community-nature-teamwork.gz"], null);
  assert.ok(found["campus-art-business.gz"]?.[0].lines[0].time);
  const marked = found["study-culture-learning.gz"].flatMap((part) => part.lines.flatMap((line) => line.segments.flatMap((segment) => segment.questions || [])));
  assert.deepEqual([...new Set(marked)].sort((a, b) => a - b), Array.from({ length: 40 }, (_, index) => index + 1));
});

test("transcript markup keeps spacing around answer marks", () => {
  const html = '<article class="transcript-section" data-section="1"><p><span class="speaker">0:10 Narrator:</span> It is <mark class="transcript-answer-hit" data-questions="4">flexible</mark><sup class="transcript-q-tag">Q4</sup> &amp; free.</p></article>';
  const sections = extractListeningTranscript([1, 2, 3, 4].map((part) => html.replace('"1"', `"${part}"`)).join(""));
  assert.deepEqual(sections[0].lines[0], {
    time: "0:10",
    speaker: "Narrator",
    segments: [{ text: "It is " }, { text: "flexible", questions: [4] }, { text: " & free." }],
  });
});
