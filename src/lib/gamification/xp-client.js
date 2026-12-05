import { hasSupabaseConfig, loadSupabase } from "@/lib/supabase/lazy";
import { XP_EVENT, pruneSessions } from "@/lib/gamification/xp.mjs";

const SESSIONS_KEY = "ielts-xp-sessions-v1";
const pending = new Map();

const sessionKey = (kind, ref) => `${kind}:${String(ref || kind).slice(0, 120)}`;

function readSessions(userId) {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(`${SESSIONS_KEY}:${userId}`) || "{}");
    return pruneSessions(parsed);
  } catch {
    return {};
  }
}

function writeSessions(userId, sessions) {
  try {
    window.localStorage.setItem(`${SESSIONS_KEY}:${userId}`, JSON.stringify(sessions));
  } catch {
  }
}

function announce(detail) {
  try {
    window.dispatchEvent(new CustomEvent(XP_EVENT, { detail }));
  } catch {
  }
}

export function startXpSession(userId, kind, ref) {
  if (!userId || !hasSupabaseConfig || typeof window === "undefined") return Promise.resolve(null);
  const key = sessionKey(kind, ref);
  const existing = readSessions(userId)[key];
  if (existing) return Promise.resolve(existing.id);
  const inFlight = pending.get(`${userId}:${key}`);
  if (inFlight) return inFlight;
  const request = loadSupabase()
    .then((supabase) => supabase.rpc("start_xp_session", { p_kind: kind, p_ref: String(ref || kind).slice(0, 120) }))
    .then(({ data, error }) => {
      if (error || !data) return null;
      writeSessions(userId, { ...readSessions(userId), [key]: { id: data, at: Date.now() } });
      return data;
    })
    .catch(() => null)
    .finally(() => pending.delete(`${userId}:${key}`));
  pending.set(`${userId}:${key}`, request);
  return request;
}

export async function awardXpSession(userId, kind, ref, scorePercent = null) {
  if (!userId || !hasSupabaseConfig || typeof window === "undefined") return null;
  const key = sessionKey(kind, ref);
  const id = (await pending.get(`${userId}:${key}`)) || readSessions(userId)[key]?.id;
  if (!id) return null;
  try {
    const supabase = await loadSupabase();
    const { data, error } = await supabase.rpc("award_xp_session", { p_session: id, p_score_percent: scorePercent == null ? null : Math.round(scorePercent) });
    if (error) return null;
    const sessions = readSessions(userId);
    delete sessions[key];
    writeSessions(userId, sessions);
    announce({ kind, ...data });
    return data;
  } catch {
    return null;
  }
}

export async function awardXpAction(userId, kind, ref = null) {
  if (!userId || !hasSupabaseConfig || typeof window === "undefined") return null;
  try {
    const supabase = await loadSupabase();
    const { data, error } = await supabase.rpc("award_xp_action", { p_kind: kind, p_ref: ref });
    if (error) return null;
    if (data?.awarded) announce({ kind, ...data });
    return data;
  } catch {
    return null;
  }
}

export async function fetchMyXp() {
  if (!hasSupabaseConfig) return null;
  const supabase = await loadSupabase();
  const { data, error } = await supabase.rpc("get_my_xp");
  if (error) throw error;
  return data;
}

export async function fetchLeaderboard(period) {
  const supabase = await loadSupabase();
  const { data, error } = await supabase.rpc("get_leaderboard", { p_period: period });
  if (error) throw error;
  return data;
}

export async function setLeaderboardOptIn(value) {
  const supabase = await loadSupabase();
  const { data, error } = await supabase.rpc("set_leaderboard_opt_in", { p_value: value });
  if (error) throw error;
  return data;
}
