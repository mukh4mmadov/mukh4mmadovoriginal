import clsx from "clsx";

export function cn(...inputs) {
  return clsx(inputs);
}

export function getCEFRColor(level) {
  const colors = {
    A1: "bg-emerald-500/20 text-ink-success border-emerald-500/30",
    A2: "bg-green-500/20 text-ink-success border-green-500/30",
    B1: "bg-yellow-500/20 text-ink-warning border-yellow-500/30",
    B2: "bg-orange-500/20 text-ink-orange border-orange-500/30",
    C1: "bg-red-500/20 text-ink-danger border-red-500/30",
    C2: "bg-purple-500/20 text-ink-violet border-purple-500/30",
  };
  return colors[level] || colors.A1;
}

export function getCEFRLabel(level) {
  const labels = {
    A1: "Beginner",
    A2: "Elementary",
    B1: "Intermediate",
    B2: "Upper Intermediate",
    C1: "Advanced",
    C2: "Proficiency",
  };
  return labels[level] || level;
}

export function calculateSM2(
  quality,
  repetitions,
  easeFactor,
  interval
) {
  let newEase = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (newEase < 1.3) newEase = 1.3;

  let newReps = repetitions;
  let newInterval = interval;

  if (quality < 3) {
    newReps = 0;
    newInterval = 1;
  } else {
    if (newReps === 0) {
      newInterval = 1;
    } else if (newReps === 1) {
      newInterval = 6;
    } else {
      newInterval = Math.round(interval * newEase);
    }
    newReps += 1;
  }

  return { repetitions: newReps, easeFactor: newEase, interval: newInterval };
}

export function getStoredProgress() {
  if (typeof window === "undefined") return null;
  try {
    const data = localStorage.getItem("linguaflow-progress");
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export function saveProgress(data) {
  if (typeof window === "undefined") return;
  localStorage.setItem("linguaflow-progress", JSON.stringify(data));
}
