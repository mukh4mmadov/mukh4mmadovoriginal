export const EXAM_SETTINGS_KEY = "ielts-exam-settings-v1";

export const TEXT_SIZES = [
  { id: "standard", label: "Standard" },
  { id: "large", label: "Large" },
  { id: "xlarge", label: "Extra large" },
];

export const COLOUR_SCHEMES = [
  { id: "standard", label: "Black on white", dark: false },
  { id: "inverse", label: "White on black", dark: true },
  { id: "yellow", label: "Yellow on black", dark: true },
];

export const DEFAULT_EXAM_SETTINGS = Object.freeze({
  textSize: "standard",
  scheme: "standard",
  hideTimer: false,
  timerWarnings: true,
});

export function normalizeExamSettings(value) {
  const input = value && typeof value === "object" ? value : {};
  return {
    textSize: TEXT_SIZES.some((size) => size.id === input.textSize) ? input.textSize : DEFAULT_EXAM_SETTINGS.textSize,
    scheme: COLOUR_SCHEMES.some((scheme) => scheme.id === input.scheme) ? input.scheme : DEFAULT_EXAM_SETTINGS.scheme,
    hideTimer: typeof input.hideTimer === "boolean" ? input.hideTimer : DEFAULT_EXAM_SETTINGS.hideTimer,
    timerWarnings: typeof input.timerWarnings === "boolean" ? input.timerWarnings : DEFAULT_EXAM_SETTINGS.timerWarnings,
  };
}

const isValidScheme = (id) => COLOUR_SCHEMES.some((scheme) => scheme.id === id);

function readStoredExamSettings(storage) {
  try {
    const parsed = JSON.parse(storage?.getItem(EXAM_SETTINGS_KEY) || "null");
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export const hasStoredExamScheme = (storage) => isValidScheme(readStoredExamSettings(storage)?.scheme);

export const defaultSchemeForSite = (siteIsDark) => (siteIsDark ? "inverse" : "standard");

export function readExamSettings(storage, fallbackScheme = DEFAULT_EXAM_SETTINGS.scheme) {
  const stored = readStoredExamSettings(storage);
  const settings = normalizeExamSettings(stored);
  return { ...settings, scheme: isValidScheme(stored?.scheme) ? stored.scheme : fallbackScheme };
}

export function writeExamSettings(storage, settings, { persistScheme = true } = {}) {
  try {
    const { scheme, ...rest } = normalizeExamSettings(settings);
    storage.setItem(EXAM_SETTINGS_KEY, JSON.stringify(persistScheme ? { ...rest, scheme } : rest));
    return true;
  } catch {
    return false;
  }
}

export const isDarkScheme = (schemeId) => Boolean(COLOUR_SCHEMES.find((scheme) => scheme.id === schemeId)?.dark);

export function formatTimeLeft(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  if (safe >= 60) {
    const minutes = Math.ceil(safe / 60);
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"} left`;
  }
  return `${safe} ${safe === 1 ? "second" : "seconds"} left`;
}

export function formatTimeShort(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  return safe >= 60 ? `${Math.ceil(safe / 60)} min` : `${safe} s`;
}

export function toggleFlag(flags, number) {
  const next = new Set(flags);
  if (next.has(number)) next.delete(number);
  else next.add(number);
  return [...next].sort((a, b) => a - b);
}

export const clampQuestion = (number, total) => Math.min(Math.max(1, Number(number) || 1), Math.max(1, total));

export function dueTimerWarning(secondsLeft, alreadyShown = []) {
  for (const minutes of [10, 5]) {
    if (secondsLeft <= minutes * 60 && secondsLeft > (minutes - 1) * 60 && !alreadyShown.includes(minutes)) return minutes;
  }
  return null;
}
