const DAY = 24 * 60 * 60 * 1000;
export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
const LAST_BOX = INTERVAL_DAYS.length - 1;
const KNOWN_BOX = 4;

const boxOf = (item) => Math.max(0, Math.min(LAST_BOX, Number.isInteger(item?.box) ? item.box : item?.status === "known" ? KNOWN_BOX : 0));

export function isDue(item, now = Date.now()) {
  const due = Date.parse(item?.dueAt || "");
  if (Number.isFinite(due)) return due <= now;
  return item?.status !== "known";
}

export function dueItems(items, now = Date.now()) {
  return (items || [])
    .filter((item) => isDue(item, now))
    .sort((first, second) => boxOf(first) - boxOf(second) || (Date.parse(first.dueAt || 0) || 0) - (Date.parse(second.dueAt || 0) || 0));
}

export function reviewUpdate(item, grade, now = Date.now()) {
  const current = boxOf(item);
  const box = grade === "again" ? 0 : grade === "hard" ? Math.max(1, current) : Math.min(LAST_BOX, current + (current === 0 ? 2 : 1));
  return {
    box,
    dueAt: new Date(now + INTERVAL_DAYS[box] * DAY).toISOString(),
    status: box >= KNOWN_BOX ? "known" : "learning",
    reviewCount: (Number(item?.reviewCount) || 0) + 1,
    lastReviewedAt: new Date(now).toISOString(),
  };
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const shuffle = (list, random) => {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
};

export function buildQuizQuestion(item, pool, random = Math.random) {
  const others = shuffle((pool || []).filter((entry) => entry.id !== item.id && entry.term.toLowerCase() !== item.term.toLowerCase()), random).slice(0, 3);
  if (others.length < 3) return null;
  const options = shuffle([item.term, ...others.map((entry) => entry.term)], random);
  const pattern = new RegExp(`\\b${escapeRegExp(item.term)}\\b`, "i");
  if (item.sentence && pattern.test(item.sentence)) {
    return { id: item.id, kind: "gap", prompt: item.sentence.replace(pattern, "_____"), options, answer: item.term };
  }
  if (item.note?.trim()) {
    return { id: item.id, kind: "meaning", prompt: item.note.trim(), options, answer: item.term };
  }
  return null;
}
