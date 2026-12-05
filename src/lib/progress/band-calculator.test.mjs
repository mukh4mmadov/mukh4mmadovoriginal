import test from "node:test";
import assert from "node:assert/strict";
import { calculateBands, rawBand, writingResult, parseBand } from "./band-calculator.mjs";

test("raw scores convert to bands and report empty, invalid and low states", () => {
  assert.deepEqual(rawBand("reading", "30"), { state: "ok", band: 7, raw: 30 });
  assert.equal(rawBand("listening", "39").band, 9);
  assert.equal(rawBand("reading", "").state, "empty");
  assert.equal(rawBand("reading", "41").state, "invalid");
  assert.equal(rawBand("reading", "2.5").state, "invalid");
  assert.equal(rawBand("listening", "5").state, "low");
});

test("writing combines two tasks with Task 2 counting double", () => {
  assert.equal(writingResult("6", "7").band, 6.5);
  assert.equal(writingResult("6", "").state, "partial");
  assert.equal(writingResult("", "").state, "empty");
  assert.equal(writingResult("6.3", "7").state, "invalid");
});

test("band input accepts only half steps from 0 to 9", () => {
  assert.equal(parseBand("6.5"), 6.5);
  assert.ok(Number.isNaN(parseBand("6.25")));
  assert.ok(Number.isNaN(parseBand("10")));
  assert.equal(parseBand(""), null);
});

test("overall band rounds the average of four skills to the nearest half", () => {
  const full = calculateBands({ reading: "30", listening: "30", writingTask1: "6", writingTask2: "6", speaking: "6.5" });
  assert.equal(full.complete, true);
  assert.equal(full.overall, 6.5);
  const rounded = calculateBands({ reading: "26", listening: "26", writingTask1: "6", writingTask2: "6", speaking: "6" });
  assert.equal(rounded.overall, 6.5);
  const down = calculateBands({ reading: "23", listening: "23", writingTask1: "6", writingTask2: "6", speaking: "5.5" });
  assert.equal(down.overall, 6);
});

test("partial entries give no overall until all four skills are known", () => {
  const some = calculateBands({ reading: "30", listening: "26", writingTask1: "", writingTask2: "", speaking: "" });
  assert.equal(some.overall, null);
  assert.equal(some.partialOverall, 7);
  const low = calculateBands({ reading: "30", listening: "5", writingTask1: "6", writingTask2: "6", speaking: "6" });
  assert.equal(low.overall, null);
  assert.equal(low.lowCount, 1);
});
