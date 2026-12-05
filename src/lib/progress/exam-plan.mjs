const DAY = 24 * 60 * 60 * 1000;

export function daysUntil(examDate, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate || "") || !/^\d{4}-\d{2}-\d{2}$/.test(today || "")) return null;
  return Math.round((Date.parse(`${examDate}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / DAY);
}

export function examPhase(daysLeft) {
  if (daysLeft == null) return null;
  if (daysLeft < 0) return { id: "passed", label: "Exam date passed", advice: "Set your next exam date to get a new plan." };
  if (daysLeft <= 2) return { id: "rest", label: "Rest and review", advice: "No new tests now. Look over your mistakes and words, sleep well and arrive early." };
  if (daysLeft <= 14) return { id: "sprint", label: "Final sprint", advice: "Practise under exam conditions and fix your weakest areas." };
  if (daysLeft <= 42) return { id: "exam-practice", label: "Exam practice", advice: "Take a full mock every week and drill the question types you miss most." };
  return { id: "build", label: "Build your skills", advice: "Practise a little every day; each skill counts the same." };
}

const SKILL_TASKS = {
  reading: { id: "skill-reading", title: "Practise a Reading passage", href: "/reading", track: { kind: "reading-passage" } },
  listening: { id: "skill-listening", title: "Take a Listening test", href: "/listening", track: { kind: "listening-test" } },
  writing: { id: "skill-writing", title: "Write a Task 2 essay for feedback", href: "/writing", track: { kind: "writing-feedback" } },
};
const FIRST_BAND_TASKS = {
  reading: { id: "skill-reading", title: "Take the Reading mock to get a band", href: "/readingmock", track: { kind: "reading-mock" } },
  listening: { id: "skill-listening", title: "Take a Listening test", href: "/listening", track: { kind: "listening-test" } },
  writing: { id: "skill-writing", title: "Take a full Writing test", href: "/writing/test", track: { kind: "writing-feedback" } },
};
const typeLabel = (type) => String(type).replace(/-/g, " ");

export function buildExamPlan({ daysLeft, targetBand, estimate, weakestQuestionType, daysSinceFullMock, savedWords = 0, dueWords = 0, weekGoalMet = false }) {
  const phase = examPhase(daysLeft);
  const overall = estimate?.overall ?? null;
  const gap = overall != null && targetBand != null ? Math.round((Number(targetBand) - overall) * 2) / 2 : null;
  const tasks = [];
  if (!phase || phase.id === "passed") return { phase, gap, tasks, light: false };

  if (phase.id === "rest") {
    tasks.push({ id: "rest-mistakes", title: "Look over your saved mistakes", why: "Remind yourself of traps without tiring yourself.", href: "/review", track: { kind: "mistake-reviewed" } });
    if (savedWords > 0) tasks.push({ id: "rest-words", title: "Read through your saved words", why: `${savedWords} words in your notebook.`, href: "/vocabulary", track: { kind: "word-reviewed" } });
    return { phase, gap, tasks, light: false };
  }

  const mockEvery = phase.id === "sprint" ? 3 : phase.id === "exam-practice" ? 7 : 21;
  if (daysSinceFullMock == null || daysSinceFullMock >= mockEvery) {
    tasks.push({
      id: "full-mock",
      title: "Take a full mock test",
      why: daysSinceFullMock == null ? "See your band in all three parts." : `Your last full mock was ${daysSinceFullMock} days ago.`,
      href: "/full-mock",
      track: { kind: "full-mock" },
    });
  }

  const missing = estimate?.missing?.[0];
  const focusSkill = missing?.id || estimate?.weakest?.id || "reading";
  const skillTask = (missing ? FIRST_BAND_TASKS : SKILL_TASKS)[focusSkill] || SKILL_TASKS.reading;
  tasks.push({
    ...skillTask,
    why: missing
      ? `You have no ${missing.label} result yet.`
      : estimate?.weakest
        ? `${estimate.weakest.label} is your lowest band (${Number(estimate.weakest.result.band).toFixed(1)}).`
        : "Daily practice keeps your skills sharp.",
  });

  if (weakestQuestionType) {
    tasks.push({
      id: "drill",
      title: `Drill 10 ${weakestQuestionType.label || typeLabel(weakestQuestionType.type)} questions`,
      why: `Your accuracy on this type is ${Math.round(weakestQuestionType.accuracy * 100)}%.`,
      href: `/reading/practice/${weakestQuestionType.type}`,
      track: { kind: "drill-round", type: weakestQuestionType.type },
    });
  }

  const reviewCount = Math.min(dueWords, 10);
  tasks.push(dueWords > 0
    ? { id: "words", title: `Review ${reviewCount} ${reviewCount === 1 ? "word" : "words"} due today`, why: dueWords > reviewCount ? `${dueWords} words are due; start with 10.` : "Spaced review fixes words in long-term memory.", href: "/vocabulary", track: { kind: "word-reviewed", count: reviewCount } }
    : savedWords > 0
    ? { id: "words", title: "Quiz yourself on your saved words", why: `${savedWords} words in your notebook, none due today.`, href: "/vocabulary", track: { kind: "word-reviewed", count: Math.min(5, savedWords) } }
    : { id: "words", title: "Save 3 new words while reading", why: "A wider vocabulary lifts every skill.", href: "/reading", track: { kind: "word-saved", count: 3 } });

  const light = weekGoalMet && phase.id !== "sprint";
  return { phase, gap, tasks: tasks.slice(0, light ? 2 : 4), light };
}
