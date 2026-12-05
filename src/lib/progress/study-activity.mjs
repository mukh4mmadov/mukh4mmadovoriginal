import { localDayKey } from "../missions/daily-missions.mjs";

export const TODAY_PLAN_KEY = "ielts-today-plan-v1";
export const todayPlanStorageKey = (userId) => `${TODAY_PLAN_KEY}:${userId || "guest"}`;

const toMs = (value) => {
  const ms = typeof value === "number" ? value : Date.parse(value || "");
  return Number.isFinite(ms) && ms > 0 ? ms : null;
};

export function collectActivity({ progress = [], mockResults = [], listening = [], writing = [], drillRounds = [], fullMocks = [], vocabulary = [] } = {}) {
  const events = [];
  const push = (kind, value, meta) => {
    const at = toMs(value);
    if (at) events.push(meta ? { kind, at, ...meta } : { kind, at });
  };
  for (const item of Object.values(progress || {})) {
    const history = Array.isArray(item?.attemptHistory) ? item.attemptHistory : [];
    if (history.length) history.forEach((attempt) => push("reading-passage", Number(attempt?.timestamp), { slug: item.slug }));
    else if (item?.completed) push("reading-passage", Number(item.lastAttempt), { slug: item.slug });
  }
  (mockResults || []).forEach((result) => push("reading-mock", result?.completedAt));
  (listening || []).forEach((attempt) => push("listening-test", attempt?.completedAt));
  (writing || []).forEach((entry) => push("writing-feedback", entry?.createdAt));
  (drillRounds || []).forEach((round) => push("drill-round", round?.completedAt, { type: round?.type }));
  (fullMocks || []).forEach((session) => push("full-mock", session?.completedAt));
  (vocabulary || []).forEach((item) => {
    push("word-saved", item?.createdAt);
    push("word-reviewed", item?.lastReviewedAt);
  });
  return events.sort((first, second) => first.at - second.at);
}

const STUDY_KINDS = new Set(["reading-passage", "reading-mock", "listening-test", "writing-feedback", "drill-round", "full-mock", "word-reviewed"]);

export function studyDays(events) {
  return new Set((events || []).filter((event) => STUDY_KINDS.has(event.kind)).map((event) => localDayKey(event.at)));
}

export function weekDays(today) {
  const cursor = new Date(`${today}T12:00:00`);
  const offset = (cursor.getDay() + 6) % 7;
  cursor.setDate(cursor.getDate() - offset);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(cursor);
    day.setDate(cursor.getDate() + index);
    return localDayKey(day);
  });
}

export function weekStatus(events, today, goalDays) {
  const days = weekDays(today);
  const studied = studyDays(events);
  const goal = Math.max(1, Math.min(7, Number(goalDays) || 4));
  const before = days.filter((day) => day < today && studied.has(day)).length;
  const studiedToday = studied.has(today);
  const done = before + (studiedToday ? 1 : 0);
  const daysLeft = days.filter((day) => day >= today).length;
  const neededFromToday = Math.max(0, goal - before);
  return {
    goal,
    done,
    studiedToday,
    days: days.map((day) => ({ day, studied: studied.has(day), isToday: day === today, future: day > today })),
    metBeforeToday: before >= goal,
    met: done >= goal,
    behind: neededFromToday > daysLeft,
    neededFromToday,
    daysLeft,
  };
}

function countFor(track, events, day, context) {
  if (track.kind === "mistake-reviewed") {
    const baseline = new Set(context.baselineReviewedIds || []);
    return (context.reviewedIds || []).filter((id) => !baseline.has(id)).length;
  }
  return (events || []).filter((event) => event.kind === track.kind
    && localDayKey(event.at) === day
    && (!track.type || event.type === track.type)).length;
}

export function taskStatus(task, events, day, context = {}) {
  const target = Math.max(1, task.track?.count || 1);
  const progress = task.track ? Math.min(target, countFor(task.track, events, day, context)) : 0;
  return { ...task, target, progress, done: Boolean(task.track) && progress >= target };
}

export function planSignature(goal) {
  return `${goal?.exam_date || ""}|${goal?.target_band || ""}|${goal?.study_days_per_week || ""}`;
}

export function ensureTodayPlan(stored, day, signature, makePlan, reviewedIds = []) {
  if (stored?.date === day && stored.signature === signature && stored.plan) return { record: stored, fresh: false };
  return { record: { date: day, signature, plan: makePlan(), baselineReviewedIds: [...reviewedIds] }, fresh: true };
}
