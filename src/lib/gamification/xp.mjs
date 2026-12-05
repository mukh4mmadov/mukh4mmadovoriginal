export const XP_EVENT = "ielts:xp-awarded";
export const DAILY_XP_CAP = 400;

export const levelThreshold = (level) => 25 * (level - 1) * (level + 2);

export function levelInfo(totalXp) {
  const xp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  while (levelThreshold(level + 1) <= xp) level += 1;
  const floor = levelThreshold(level);
  const next = levelThreshold(level + 1);
  return { level, xp, floor, next, intoLevel: xp - floor, needed: next - floor, progress: (xp - floor) / (next - floor) };
}

export const XP_RULES = [
  { id: "reading_passage", label: "Reading passage", points: "20 XP, 30 XP at 80% or more" },
  { id: "drill_round", label: "Question-type drill", points: "15 XP" },
  { id: "reading_mock", label: "Reading mock", points: "60 XP" },
  { id: "listening_test", label: "Listening test", points: "50 XP" },
  { id: "writing_task", label: "Writing task with feedback", points: "40 XP" },
  { id: "full_mock", label: "Full IELTS mock", points: "150 XP" },
  { id: "missions_day", label: "All daily missions", points: "25 XP" },
  { id: "word_saved", label: "New word saved", points: "2 XP, up to 10 words a day" },
];

export const BADGES = [
  { id: "first-passage", title: "First passage", description: "Finish your first Reading passage." },
  { id: "passages-25", title: "Bookworm", description: "Finish 25 Reading passages." },
  { id: "first-mock", title: "Mock ready", description: "Finish a full Reading mock." },
  { id: "mocks-5", title: "Mock regular", description: "Finish 5 Reading mocks." },
  { id: "listening-5", title: "Good listener", description: "Finish 5 Listening tests." },
  { id: "first-writing", title: "First essay", description: "Get feedback on a Writing task." },
  { id: "drills-20", title: "Drill sergeant", description: "Finish 20 question-type drills." },
  { id: "full-mock", title: "Exam day rehearsal", description: "Finish a full IELTS mock." },
  { id: "streak-7", title: "One week strong", description: "Study 7 days in a row." },
  { id: "streak-30", title: "Unstoppable", description: "Study 30 days in a row." },
  { id: "level-5", title: "Level 5", description: "Reach level 5." },
  { id: "level-10", title: "Level 10", description: "Reach level 10." },
];

const REASONS = {
  too_fast: "No XP this time: it was finished faster than the minimum time for this activity.",
  repeat_today: "No XP this time: you already earned XP for this today.",
  kind_cap: "No XP this time: you reached today's limit for this activity.",
  daily_cap: `You reached today's limit of ${DAILY_XP_CAP} XP. Come back tomorrow.`,
  no_feedback: "No XP this time: Writing XP needs AI feedback.",
  expired: "No XP this time: the activity was open for too long.",
};

export const xpReasonMessage = (reason) => REASONS[reason] || null;

const SESSION_TTL = { full_mock: 24 * 60 * 60 * 1000 };
const DEFAULT_TTL = 6 * 60 * 60 * 1000;

export function sessionTtl(kind) {
  return SESSION_TTL[kind] || DEFAULT_TTL;
}

export function pruneSessions(sessions, now = Date.now()) {
  return Object.fromEntries(Object.entries(sessions || {}).filter(([key, entry]) => entry?.id && Number(entry.at) > 0 && now - entry.at < sessionTtl(key.split(":")[0])));
}
