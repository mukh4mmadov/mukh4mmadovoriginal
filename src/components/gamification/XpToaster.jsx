"use client";

import { useEffect, useState } from "react";
import { Award, Sparkles } from "lucide-react";
import { BADGES, XP_EVENT, xpReasonMessage } from "@/lib/gamification/xp.mjs";

const badgeTitle = (id, fallback) => BADGES.find((badge) => badge.id === id)?.title || fallback;

export default function XpToaster() {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let timer;
    const onAward = (event) => {
      const detail = event.detail || {};
      const message = detail.awarded
        ? { title: `+${detail.points} XP`, body: `Level ${detail.level} · ${detail.total} XP in total`, badges: (detail.badges || []).map((badge) => badgeTitle(badge.id, badge.title)) }
        : xpReasonMessage(detail.reason) ? { title: "No XP this time", body: xpReasonMessage(detail.reason), badges: [] } : null;
      if (!message) return;
      window.clearTimeout(timer);
      setToast(message);
      timer = window.setTimeout(() => setToast(null), message.badges.length ? 7000 : 4500);
    };
    window.addEventListener(XP_EVENT, onAward);
    return () => {
      window.removeEventListener(XP_EVENT, onAward);
      window.clearTimeout(timer);
    };
  }, []);

  if (!toast) return null;
  return (
    <div role="status" aria-live="polite" className="fixed inset-x-3 bottom-24 z-[70] mx-auto max-w-sm animate-slide-up rounded-2xl border border-brand-400/30 bg-surface p-4 shadow-lift sm:bottom-6 sm:left-auto sm:right-6 sm:mx-0">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-500 text-white"><Sparkles size={18} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold text-fg">{toast.title}</p>
          <p className="text-sm text-fg-muted">{toast.body}</p>
          {toast.badges.map((title) => (
            <p key={title} className="mt-2 flex items-center gap-2 text-sm font-semibold text-ink-warning"><Award size={16} aria-hidden="true" /> New badge: {title}</p>
          ))}
        </div>
        <button type="button" onClick={() => setToast(null)} className="text-xs text-fg-subtle underline">Close</button>
      </div>
    </div>
  );
}
