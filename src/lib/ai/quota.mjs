export const AI_KINDS = ["coach", "writing", "speaking"];

const DEFAULT_LIMITS = { coach: 30, writing: 5, speaking: 5 };
const LIMIT_ENV = { coach: "COACH_DAILY_LIMIT", writing: "WRITING_DAILY_LIMIT", speaking: "SPEAKING_DAILY_LIMIT" };

export function dailyLimit(kind, env = process.env) {
  const configured = Math.floor(Number(env?.[LIMIT_ENV[kind]]));
  if (Number.isFinite(configured) && configured >= 1) return Math.min(configured, 500);
  return DEFAULT_LIMITS[kind];
}

export function tashkentDay(now = new Date()) {
  return new Date(now.getTime() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

const isMissingFunction = (error) => error?.code === "PGRST202" || error?.code === "42883";

export function createMemoryQuota() {
  const counts = new Map();
  return {
    consume(userId, kind, limit, now = new Date()) {
      const key = `${userId}:${kind}:${tashkentDay(now)}`;
      if (counts.size > 10000) counts.clear();
      const used = counts.get(key) || 0;
      if (used >= limit) return -1;
      counts.set(key, used + 1);
      return limit - used - 1;
    },
    release(userId, kind, now = new Date()) {
      const key = `${userId}:${kind}:${tashkentDay(now)}`;
      const used = counts.get(key) || 0;
      if (used > 0) counts.set(key, used - 1);
    },
  };
}

const memoryQuota = createMemoryQuota();

export async function consumeAiQuota(supabase, userId, kind, { env = process.env, memory = memoryQuota, countUsedToday } = {}) {
  if (!AI_KINDS.includes(kind)) throw new Error(`Unknown AI usage kind: ${kind}`);
  const limit = dailyLimit(kind, env);
  const { data, error } = await supabase.rpc("consume_ai_quota", { p_kind: kind, p_limit: limit });
  if (error) {
    if (!isMissingFunction(error)) throw error;
    if (countUsedToday) {
      const used = await countUsedToday();
      if (Number.isFinite(used)) {
        return { allowed: used < limit, remaining: Math.max(0, limit - used - 1), limit, source: "table" };
      }
    }
    const remaining = memory.consume(userId, kind, limit);
    return { allowed: remaining >= 0, remaining: Math.max(0, remaining), limit, source: "memory" };
  }
  const remaining = Number(data);
  return { allowed: remaining >= 0, remaining: Math.max(0, remaining), limit, source: "database" };
}

export async function releaseAiQuota(supabase, userId, kind, usage, { memory = memoryQuota } = {}) {
  if (!usage?.allowed || usage.source === "table") return;
  if (usage.source === "memory") {
    memory.release(userId, kind);
    return;
  }
  const { error } = await supabase.rpc("release_ai_quota", { p_kind: kind });
  if (error) console.error("AI quota could not be released:", error);
}
