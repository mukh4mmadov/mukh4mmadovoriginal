import test from "node:test";
import assert from "node:assert/strict";
import { consumeAiQuota, createMemoryQuota, dailyLimit, releaseAiQuota, tashkentDay } from "./quota.mjs";

const rpcClient = (handler) => {
  const calls = [];
  return { calls, rpc: async (name, args) => { calls.push({ name, args }); return handler(name, args); } };
};

test("daily limits use safe defaults and honour configured values", () => {
  assert.equal(dailyLimit("coach", {}), 30);
  assert.equal(dailyLimit("writing", { WRITING_DAILY_LIMIT: "8" }), 8);
  assert.equal(dailyLimit("speaking", { SPEAKING_DAILY_LIMIT: "0" }), 5);
  assert.equal(dailyLimit("coach", { COACH_DAILY_LIMIT: "100000" }), 500);
});

test("Tashkent day changes at local midnight, not UTC midnight", () => {
  assert.equal(tashkentDay(new Date("2026-03-01T18:59:00Z")), "2026-03-01");
  assert.equal(tashkentDay(new Date("2026-03-01T19:00:00Z")), "2026-03-02");
});

test("database quota reports remaining requests and refusals", async () => {
  const allowed = await consumeAiQuota(rpcClient(() => ({ data: 4, error: null })), "u1", "writing", { env: {} });
  assert.deepEqual(allowed, { allowed: true, remaining: 4, limit: 5, source: "database" });
  const refused = await consumeAiQuota(rpcClient(() => ({ data: -1, error: null })), "u1", "writing", { env: {} });
  assert.equal(refused.allowed, false);
  assert.equal(refused.remaining, 0);
});

test("a missing quota function falls back to an in-memory counter", async () => {
  const memory = createMemoryQuota();
  const client = rpcClient(() => ({ data: null, error: { code: "PGRST202" } }));
  const env = { SPEAKING_DAILY_LIMIT: "2" };
  const first = await consumeAiQuota(client, "u1", "speaking", { env, memory });
  const second = await consumeAiQuota(client, "u1", "speaking", { env, memory });
  const third = await consumeAiQuota(client, "u1", "speaking", { env, memory });
  assert.deepEqual([first.allowed, second.allowed, third.allowed], [true, true, false]);
  await releaseAiQuota(client, "u1", "speaking", second, { memory });
  assert.equal((await consumeAiQuota(client, "u1", "speaking", { env, memory })).allowed, true);
});

test("other database errors are not hidden", async () => {
  const client = rpcClient(() => ({ data: null, error: { code: "28000", message: "Guest" } }));
  await assert.rejects(() => consumeAiQuota(client, "u1", "coach", { env: {} }));
  await assert.rejects(() => consumeAiQuota(client, "u1", "unknown", { env: {} }));
});

test("releasing a database quota calls the release function only for allowed requests", async () => {
  const client = rpcClient(() => ({ data: null, error: null }));
  await releaseAiQuota(client, "u1", "coach", { allowed: false, source: "database" });
  await releaseAiQuota(client, "u1", "coach", { allowed: true, source: "database" });
  assert.deepEqual(client.calls, [{ name: "release_ai_quota", args: { p_kind: "coach" } }]);
});

test("a missing quota function can count today's saved rows instead", async () => {
  const client = rpcClient(() => ({ data: null, error: { code: "PGRST202" } }));
  const under = await consumeAiQuota(client, "u1", "writing", { env: {}, countUsedToday: async () => 3 });
  assert.deepEqual(under, { allowed: true, remaining: 1, limit: 5, source: "table" });
  const over = await consumeAiQuota(client, "u1", "writing", { env: {}, countUsedToday: async () => 5 });
  assert.equal(over.allowed, false);
  await releaseAiQuota(client, "u1", "writing", under);
  assert.equal(client.calls.filter((call) => call.name === "release_ai_quota").length, 0);
});
