import assert from "node:assert/strict";
import test from "node:test";
import { BADGES, levelInfo, levelThreshold, pruneSessions, xpReasonMessage } from "./xp.mjs";

test("levels match the server formula", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(levelThreshold), [0, 100, 250, 450, 700]);
  assert.equal(levelInfo(0).level, 1);
  assert.equal(levelInfo(99).level, 1);
  assert.equal(levelInfo(100).level, 2);
  assert.equal(levelInfo(449).level, 3);
  const info = levelInfo(300);
  assert.deepEqual([info.level, info.intoLevel, info.needed, info.next], [3, 50, 200, 450]);
  assert.equal(levelInfo(-5).xp, 0);
});

test("stored sessions expire and bad entries are dropped", () => {
  const now = 10 * 24 * 60 * 60 * 1000;
  const kept = pruneSessions({
    "reading_passage:a": { id: "1", at: now - 60 * 60 * 1000 },
    "reading_passage:b": { id: "2", at: now - 7 * 60 * 60 * 1000 },
    "full_mock:c": { id: "3", at: now - 20 * 60 * 60 * 1000 },
    "drill_round:d": { at: now },
  }, now);
  assert.deepEqual(Object.keys(kept), ["reading_passage:a", "full_mock:c"]);
});

test("badge ids are unique and reasons have messages", () => {
  assert.equal(new Set(BADGES.map((badge) => badge.id)).size, BADGES.length);
  assert.match(xpReasonMessage("too_fast"), /minimum time/);
  assert.equal(xpReasonMessage("already_awarded"), null);
});
