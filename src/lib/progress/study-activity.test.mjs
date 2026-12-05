import assert from "node:assert/strict";
import test from "node:test";
import { localDayKey } from "../missions/daily-missions.mjs";
import { buildExamPlan } from "./exam-plan.mjs";
import { collectActivity, ensureTodayPlan, planSignature, taskStatus, weekDays, weekStatus } from "./study-activity.mjs";

const at = (day, hour = 10) => new Date(`${day}T${String(hour).padStart(2, "0")}:00:00`).getTime();

test("activity comes from every saved source and ignores bad dates", () => {
  const events = collectActivity({
    progress: [{ slug: "a", attemptHistory: [{ timestamp: at("2026-12-07") }] }, { slug: "b", completed: true, lastAttempt: at("2026-12-06") }, { slug: "c", attemptHistory: [] }],
    mockResults: [{ completedAt: new Date(at("2026-12-07", 11)).toISOString() }],
    listening: [{ completedAt: "nope" }],
    writing: [{ createdAt: new Date(at("2026-12-07", 12)).toISOString() }],
    drillRounds: [{ type: "matching-headings", completedAt: new Date(at("2026-12-07", 13)).toISOString() }],
    vocabulary: [{ createdAt: new Date(at("2026-12-01")).toISOString(), lastReviewedAt: new Date(at("2026-12-07", 14)).toISOString() }],
  });
  assert.deepEqual(events.map((event) => event.kind), ["word-saved", "reading-passage", "reading-passage", "reading-mock", "writing-feedback", "drill-round", "word-reviewed"]);
  assert.equal(events.find((event) => event.kind === "drill-round").type, "matching-headings");
});

test("plan tasks tick off from today's activity only", () => {
  const today = "2026-12-07";
  const events = collectActivity({
    drillRounds: [{ type: "matching-headings", completedAt: new Date(at(today)).toISOString() }, { type: "true-false-not-given", completedAt: new Date(at(today)).toISOString() }],
    vocabulary: [1, 2, 3].map((index) => ({ createdAt: new Date(at("2026-12-06")).toISOString(), lastReviewedAt: new Date(at(index === 3 ? "2026-12-06" : today)).toISOString() })),
    listening: [{ completedAt: new Date(at("2026-12-06")).toISOString() }],
  });
  const drill = taskStatus({ id: "drill", track: { kind: "drill-round", type: "matching-headings" } }, events, today);
  assert.equal(drill.done, true);
  const otherDrill = taskStatus({ id: "drill", track: { kind: "drill-round", type: "sentence-completion" } }, events, today);
  assert.equal(otherDrill.done, false);
  const words = taskStatus({ id: "words", track: { kind: "word-reviewed", count: 3 } }, events, today);
  assert.deepEqual([words.progress, words.target, words.done], [2, 3, false]);
  assert.equal(taskStatus({ id: "l", track: { kind: "listening-test" } }, events, today).done, false);
  const mistakes = taskStatus({ id: "m", track: { kind: "mistake-reviewed" } }, events, today, { reviewedIds: ["x", "y"], baselineReviewedIds: ["x"] });
  assert.equal(mistakes.done, true);
  assert.equal(taskStatus({ id: "none" }, events, today).done, false);
});

test("weeks run Monday to Sunday and count study days against the goal", () => {
  assert.deepEqual(weekDays("2026-12-09"), ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
  assert.equal(weekDays("2026-12-13")[0], "2026-12-07");
  const events = collectActivity({ progress: [{ slug: "a", attemptHistory: [at("2026-12-07"), at("2026-12-08"), at("2026-12-08", 15), at("2026-12-04")].map((timestamp) => ({ timestamp })) }], vocabulary: [{ createdAt: new Date(at("2026-12-09")).toISOString() }] });
  const week = weekStatus(events, "2026-12-09", 4);
  assert.deepEqual([week.done, week.studiedToday, week.met, week.metBeforeToday, week.neededFromToday, week.daysLeft, week.behind], [2, false, false, false, 2, 5, false]);
  assert.equal(weekStatus(events, "2026-12-09", 2).metBeforeToday, true);
  assert.equal(weekStatus(events, "2026-12-12", 7).behind, true);
});

test("today's plan is frozen for the day and rebuilt when the goal changes", () => {
  const goal = { exam_date: "2027-01-10", target_band: "7.0", study_days_per_week: 4 };
  let built = 0;
  const make = () => { built += 1; return { tasks: [built] }; };
  const first = ensureTodayPlan(null, "2026-12-07", planSignature(goal), make, ["a"]);
  assert.equal(first.fresh, true);
  assert.deepEqual(first.record.baselineReviewedIds, ["a"]);
  const again = ensureTodayPlan(first.record, "2026-12-07", planSignature(goal), make);
  assert.equal(again.fresh, false);
  assert.equal(again.record.plan.tasks[0], 1);
  assert.equal(ensureTodayPlan(first.record, "2026-12-08", planSignature(goal), make).record.plan.tasks[0], 2);
  assert.equal(ensureTodayPlan(first.record, "2026-12-07", planSignature({ ...goal, target_band: "7.5" }), make).fresh, true);
});

test("a met weekly goal makes the day light, except in the final sprint", () => {
  const estimate = { overall: 6, missing: [], weakest: { id: "reading", label: "Reading", result: { band: 6 } } };
  const base = { targetBand: 7, estimate, weakestQuestionType: { type: "matching-headings", accuracy: 0.5 }, daysSinceFullMock: 30, savedWords: 5 };
  const light = buildExamPlan({ ...base, daysLeft: 60, weekGoalMet: true });
  assert.equal(light.light, true);
  assert.equal(light.tasks.length, 2);
  assert.ok(light.tasks.every((task) => task.track));
  const sprint = buildExamPlan({ ...base, daysLeft: 10, weekGoalMet: true });
  assert.equal(sprint.light, false);
  assert.equal(sprint.tasks.length, 4);
  assert.equal(buildExamPlan({ ...base, daysLeft: 60, dueWords: 25 }).tasks.at(-1).track.count, 10);
  assert.equal(localDayKey(at("2026-12-07")), "2026-12-07");
});
