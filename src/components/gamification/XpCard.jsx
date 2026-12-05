"use client";

import Link from "next/link";
import { ArrowRight, Award, Flame, Sparkles } from "lucide-react";
import Progress from "@/components/ui/Progress";
import { useMyXp } from "@/hooks/useMyXp";
import { BADGES, levelInfo } from "@/lib/gamification/xp.mjs";

export default function XpCard() {
  const { status, data } = useMyXp();
  if (status === "idle" || status === "loading" || status === "unavailable") return null;

  if (status === "guest") {
    return (
      <section aria-labelledby="xp-card-title" className="rounded-[var(--radius-card)] border border-fg/10 bg-surface p-5 shadow-card sm:p-6">
        <h2 id="xp-card-title" className="flex items-center gap-2 text-lg font-semibold text-fg"><Sparkles size={20} className="text-ink-brand" aria-hidden="true" /> XP, levels and badges</h2>
        <p className="mt-2 text-sm text-fg-muted">Sign in to earn XP for every test, drill and mock, level up and collect badges. Your practice still works without an account.</p>
        <Link href="/login?next=/home" className="btn-secondary mt-4">Sign in to earn XP</Link>
      </section>
    );
  }

  const info = levelInfo(data.total);
  const streak = data.streak?.current || 0;
  const badges = Array.isArray(data.badges) ? data.badges.length : 0;
  return (
    <section aria-labelledby="xp-card-title" className="rounded-[var(--radius-card)] border border-fg/10 bg-surface p-5 shadow-card sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="xp-card-title" className="flex items-center gap-2 text-lg font-semibold text-fg"><Sparkles size={20} className="text-ink-brand" aria-hidden="true" /> Level {info.level}</h2>
        <Link href="/achievements" className="inline-flex items-center gap-1 text-xs font-semibold text-ink-brand underline-offset-2 hover:underline">Badges{data.leaderboard_enabled ? " and leaderboard" : ""} <ArrowRight size={14} aria-hidden="true" /></Link>
      </div>
      <p className="mt-3 text-sm text-fg-muted"><span className="font-display text-2xl font-bold text-fg">{info.xp}</span> XP · {info.next - info.xp} XP to level {info.level + 1}</p>
      <Progress value={info.intoLevel} max={info.needed} label={`Level ${info.level} progress`} className="mt-2" />
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-fg/[0.04] p-2"><dt className="text-[11px] uppercase tracking-wider text-fg-subtle">This week</dt><dd className="mt-0.5 font-bold text-fg">{data.week} XP</dd></div>
        <div className="rounded-xl bg-fg/[0.04] p-2"><dt className="text-[11px] uppercase tracking-wider text-fg-subtle">Streak</dt><dd className="mt-0.5 flex items-center justify-center gap-1 font-bold text-fg"><Flame size={14} className="text-ink-warning" aria-hidden="true" />{streak} {streak === 1 ? "day" : "days"}</dd></div>
        <div className="rounded-xl bg-fg/[0.04] p-2"><dt className="text-[11px] uppercase tracking-wider text-fg-subtle">Badges</dt><dd className="mt-0.5 flex items-center justify-center gap-1 font-bold text-fg"><Award size={14} className="text-ink-brand" aria-hidden="true" />{badges}/{BADGES.length}</dd></div>
      </dl>
    </section>
  );
}
