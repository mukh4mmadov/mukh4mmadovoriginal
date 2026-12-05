import { getMockBand } from "../reading/mock-scoring.mjs";
import { getListeningBand } from "../listening/listening-scoring.mjs";
import { combinedWritingBand } from "../writing/writing-feedback.mjs";
import { roundOverallBand } from "./overall-band.mjs";

export const BAND_OPTIONS = Array.from({ length: 19 }, (_, index) => index / 2);

export function parseRaw(value) {
  if (value === "" || value == null) return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 40 ? number : NaN;
}

export function rawBand(kind, value) {
  const raw = parseRaw(value);
  if (raw === null) return { state: "empty", band: null };
  if (Number.isNaN(raw)) return { state: "invalid", band: null };
  const band = kind === "reading" ? getMockBand(raw) : getListeningBand(raw);
  if (band == null) return { state: "low", band: null, raw };
  return { state: "ok", band, raw };
}

export function parseBand(value) {
  if (value === "" || value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && number <= 9 && number * 2 === Math.round(number * 2) ? number : NaN;
}

export function writingResult(task1, task2) {
  const first = parseBand(task1);
  const second = parseBand(task2);
  if (first === null && second === null) return { state: "empty", band: null };
  if (Number.isNaN(first) || Number.isNaN(second)) return { state: "invalid", band: null };
  if (first === null || second === null) return { state: "partial", band: null };
  return { state: "ok", band: combinedWritingBand(first, second) };
}

export function speakingResult(value) {
  const band = parseBand(value);
  if (band === null) return { state: "empty", band: null };
  if (Number.isNaN(band)) return { state: "invalid", band: null };
  return { state: "ok", band };
}

export function calculateBands({ reading, listening, writingTask1, writingTask2, speaking }) {
  const parts = {
    reading: rawBand("reading", reading),
    listening: rawBand("listening", listening),
    writing: writingResult(writingTask1, writingTask2),
    speaking: speakingResult(speaking),
  };
  const known = Object.values(parts).filter((part) => part.state === "ok");
  const lowCount = Object.values(parts).filter((part) => part.state === "low").length;
  const complete = known.length === 4;
  const average = known.length ? known.reduce((sum, part) => sum + part.band, 0) / known.length : null;
  return {
    parts,
    complete,
    lowCount,
    overall: complete ? roundOverallBand(average) : null,
    partialOverall: !complete && known.length >= 2 && lowCount === 0 ? roundOverallBand(average) : null,
    knownCount: known.length,
  };
}
