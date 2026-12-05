"use client";

import { useCallback, useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { AdminPageHeader } from "@/components/admin/AdminUI";
import { readSiteSetting, writeSiteSetting } from "@/lib/site-settings";
import { fetchLeaderboard } from "@/lib/gamification/xp-client";

export default function AdminLeaderboardPage() {
  const { user } = useAuth();
  const [enabled, setEnabled] = useState(null);
  const [status, setStatus] = useState("");
  const [period, setPeriod] = useState("week");
  const [board, setBoard] = useState(null);
  const [boardError, setBoardError] = useState("");

  useEffect(() => {
    readSiteSetting("leaderboard").then((value) => setEnabled(Boolean(value?.enabled)));
  }, []);

  const loadBoard = useCallback(async () => {
    setBoardError("");
    try {
      setBoard(await fetchLeaderboard(period));
    } catch (error) {
      setBoardError(/get_leaderboard|function/i.test(error?.message || "") ? "Apply migration 028 first." : "The leaderboard could not be loaded.");
    }
  }, [period]);
  useEffect(() => { loadBoard(); }, [loadBoard]);

  const save = async (next) => {
    setStatus("");
    try {
      await writeSiteSetting("leaderboard", { enabled: next }, user?.id);
      setEnabled(next);
      setStatus(next ? "The leaderboard is now open to learners." : "The leaderboard is hidden from learners.");
    } catch (error) {
      setStatus(error.message || "Could not save.");
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader icon={Trophy} title="Leaderboard" description="Learners always earn XP and badges. The leaderboard stays hidden until you open it here." />

      <section className="rounded-2xl border border-fg/10 bg-surface p-5 shadow-card">
        <h2 className="text-lg font-semibold text-fg">Learner access</h2>
        <p className="mt-1 text-sm text-fg-muted">When open, learners see a weekly and an all-time leaderboard on the Achievements page. Only learners who join are listed, as first name and surname initial.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${enabled ? "bg-emerald-400/15 text-ink-success" : "bg-fg/10 text-fg-muted"}`}>{enabled == null ? "Loading…" : enabled ? "Open" : "Hidden"}</span>
          {enabled != null && <button type="button" onClick={() => save(!enabled)} className={enabled ? "btn-secondary" : "btn-primary"}>{enabled ? "Hide leaderboard" : "Open leaderboard"}</button>}
        </div>
        {status && <p role="status" className="mt-3 text-sm text-fg">{status}</p>}
      </section>

      <section className="rounded-2xl border border-fg/10 bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-fg">Preview (all learners)</h2>
          <div className="inline-flex rounded-xl border border-fg/10 p-1">
            {[["week", "This week"], ["all", "All time"]].map(([id, label]) => (
              <button key={id} type="button" aria-pressed={period === id} onClick={() => setPeriod(id)} className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${period === id ? "bg-brand-500 text-white" : "text-fg-muted"}`}>{label}</button>
            ))}
          </div>
        </div>
        <p className="mt-1 text-sm text-fg-muted">Admins see everyone with XP. Learners who have not joined are marked hidden and are never shown to other learners.</p>
        {boardError && <p role="alert" className="mt-3 text-sm text-ink-danger">{boardError}</p>}
        {board?.rows && (board.rows.length === 0
          ? <p className="mt-4 text-sm text-fg-muted">No XP yet.</p>
          : (
            <ol className="mt-4 divide-y divide-fg/10 overflow-hidden rounded-xl border border-fg/10">
              {board.rows.map((row) => (
                <li key={`${row.rank}-${row.name}-${row.xp}`} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="w-8 font-bold tabular-nums text-fg-subtle">#{row.rank}</span>
                  <span className="min-w-0 flex-1 truncate text-fg">{row.name}</span>
                  {!row.opted_in && <span className="rounded-full bg-fg/10 px-2 py-0.5 text-xs text-fg-muted">hidden</span>}
                  <span className="font-semibold tabular-nums text-fg">{row.xp} XP</span>
                </li>
              ))}
            </ol>
          ))}
      </section>
    </div>
  );
}
