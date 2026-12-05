"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Award, Flame, Lock, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import Progress from "@/components/ui/Progress";
import { useMyXp } from "@/hooks/useMyXp";
import { fetchLeaderboard, setLeaderboardOptIn } from "@/lib/gamification/xp-client";
import { BADGES, DAILY_XP_CAP, XP_RULES, levelInfo } from "@/lib/gamification/xp.mjs";

const card = "rounded-[var(--radius-card)] border border-fg/10 bg-surface p-5 shadow-card sm:p-6";
const formatDate = (value) => new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

function Leaderboard({ optedIn, onOptInChange }) {
  const [period, setPeriod] = useState("week");
  const [board, setBoard] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setBoard(await fetchLeaderboard(period));
    } catch {
      setError("The leaderboard could not be loaded. Please try again.");
    }
  }, [period]);
  useEffect(() => { load(); }, [load]);

  const toggle = async () => {
    setSaving(true);
    try {
      await setLeaderboardOptIn(!optedIn);
      onOptInChange();
      await load();
    } catch {
      setError("Your choice could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="leaderboard-title" className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="leaderboard-title" className="flex items-center gap-2 text-xl font-bold text-fg"><Trophy size={20} className="text-ink-warning" aria-hidden="true" /> Leaderboard</h2>
        <div role="tablist" aria-label="Leaderboard period" className="inline-flex rounded-xl border border-fg/10 p-1">
          {[["week", "This week"], ["all", "All time"]].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={period === id} onClick={() => setPeriod(id)} className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${period === id ? "bg-brand-500 text-white" : "text-fg-muted hover:text-fg"}`}>{label}</button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-fg-muted">Only learners who choose to join are listed, by first name and the first letter of their surname. The week starts on Monday, Tashkent time.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-fg/10 bg-fg/[0.03] p-3">
        <p className="min-w-0 flex-1 text-sm text-fg">{optedIn ? "You are on the leaderboard." : "You are not on the leaderboard. Others can't see you."}</p>
        <button type="button" onClick={toggle} disabled={saving} className={optedIn ? "btn-secondary" : "btn-primary"}>{saving ? "Saving…" : optedIn ? "Leave the leaderboard" : "Join the leaderboard"}</button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-ink-danger">{error}</p>}
      {board?.rows && (
        <>
          {board.rows.length === 0 ? (
            <p className="mt-4 text-sm text-fg-muted">No one has joined yet{period === "week" ? " this week" : ""}.</p>
          ) : (
            <ol className="mt-4 divide-y divide-fg/10 overflow-hidden rounded-xl border border-fg/10">
              {board.rows.map((row) => (
                <li key={`${row.rank}-${row.name}-${row.xp}`} className={`flex items-center gap-3 px-4 py-2.5 text-sm ${row.is_me ? "bg-brand-500/10" : ""}`}>
                  <span className="w-8 font-bold tabular-nums text-fg-subtle">#{row.rank}</span>
                  <span className="min-w-0 flex-1 truncate font-medium text-fg">{row.name}{row.is_me ? " (you)" : ""}{row.opted_in === false ? " · hidden" : ""}</span>
                  <span className="font-semibold tabular-nums text-fg">{row.xp} XP</span>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-3 text-sm text-fg-muted">
            {board.me?.xp ? `Your ${period === "week" ? "week" : "total"}: ${board.me.xp} XP${board.me.rank ? `, place #${board.me.rank}${optedIn ? "" : " if you joined"}` : ""}.` : `You have no XP ${period === "week" ? "this week" : "yet"}.`}
          </p>
          {!board.enabled && <p className="mt-2 text-xs text-ink-warning">Admin preview: the leaderboard is turned off for learners.</p>}
        </>
      )}
    </section>
  );
}

export default function AchievementsView() {
  const { status, data, reload } = useMyXp();

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 lg:pt-12">
      <PageHeader eyebrow="Progress" icon={Award} title="Achievements" description="Earn XP for real practice, level up and collect badges." />

      {(status === "idle" || status === "loading") && <p role="status" className="text-sm text-fg-muted">Loading your achievements…</p>}
      {status === "unavailable" && <p role="alert" className="text-sm text-fg-muted">Achievements are not available right now. Please try again later.</p>}
      {status === "guest" && (
        <section className={card}>
          <p className="text-fg">Sign in to earn XP, level up and collect badges. XP is saved to your account so it can be checked fairly.</p>
          <Link href="/login?next=/achievements" className="btn-primary mt-4">Sign in</Link>
        </section>
      )}

      {status === "ready" && data && (() => {
        const info = levelInfo(data.total);
        const earned = new Map((data.badges || []).map((badge) => [badge.id, badge.unlocked_at]));
        return (
          <div className="grid gap-6">
            <section aria-labelledby="level-title" className={card}>
              <h2 id="level-title" className="flex items-center gap-2 text-xl font-bold text-fg"><Sparkles size={20} className="text-ink-brand" aria-hidden="true" /> Level {info.level}</h2>
              <p className="mt-2 text-sm text-fg-muted"><span className="font-display text-3xl font-bold text-fg">{info.xp}</span> XP · {info.next - info.xp} XP to level {info.level + 1}</p>
              <Progress value={info.intoLevel} max={info.needed} label={`Level ${info.level} progress`} className="mt-3" />
              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Today", `${data.today} / ${DAILY_XP_CAP} XP`],
                  ["This week", `${data.week} XP`],
                  ["Streak", `${data.streak?.current || 0} days`],
                  ["Longest streak", `${data.streak?.longest || 0} days`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-fg/[0.04] p-3"><dt className="text-xs uppercase tracking-wider text-fg-subtle">{label}</dt><dd className="mt-1 flex items-center gap-1 font-bold text-fg">{label.includes("treak") && <Flame size={15} className="text-ink-warning" aria-hidden="true" />}{value}</dd></div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="badges-title" className={card}>
              <h2 id="badges-title" className="flex items-center gap-2 text-xl font-bold text-fg"><Award size={20} className="text-ink-brand" aria-hidden="true" /> Badges · {earned.size} of {BADGES.length}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {BADGES.map((badge) => {
                  const at = earned.get(badge.id);
                  return (
                    <li key={badge.id} className={`flex items-start gap-3 rounded-xl border p-4 ${at ? "border-amber-400/30 bg-amber-400/[0.06]" : "border-fg/10 bg-fg/[0.02]"}`}>
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${at ? "bg-amber-400/20 text-ink-warning" : "bg-fg/5 text-fg-faint"}`}>{at ? <Award size={18} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}</span>
                      <span className="min-w-0">
                        <span className={`block font-semibold ${at ? "text-fg" : "text-fg-muted"}`}>{badge.title}</span>
                        <span className="block text-xs text-fg-subtle">{badge.description}</span>
                        <span className="mt-1 block text-xs font-medium text-fg-subtle">{at ? `Earned ${formatDate(at)}` : "Not earned yet"}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            {data.leaderboard_enabled && <Leaderboard optedIn={Boolean(data.opted_in)} onOptInChange={reload} />}

            <section aria-labelledby="xp-rules-title" className={card}>
              <h2 id="xp-rules-title" className="flex items-center gap-2 text-xl font-bold text-fg"><ShieldCheck size={20} className="text-ink-success" aria-hidden="true" /> How XP works</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {XP_RULES.map((rule) => (
                  <li key={rule.id} className="flex items-center justify-between gap-3 rounded-xl bg-fg/[0.03] px-4 py-2.5 text-sm"><span className="text-fg">{rule.label}</span><span className="text-right font-semibold text-fg-muted">{rule.points}</span></li>
                ))}
              </ul>
              <p className="mt-4 text-sm leading-6 text-fg-muted">XP is checked on our server so it stays fair. Each activity must take at least a realistic minimum time, a passage, mock or test counts once a day, each activity has a daily limit, and you can earn up to {DAILY_XP_CAP} XP a day. XP needs an internet connection; practice done offline still counts in your plan and statistics.</p>
            </section>
          </div>
        );
      })()}
    </main>
  );
}
