"use client";

import { useEffect, useState } from "react";
import { m, useReducedMotion } from "framer-motion";
import { Check, Clock3, Flag } from "lucide-react";

const OPTIONS = ["TRUE", "FALSE", "NOT GIVEN"];
const LINES = [92, 100, 86, 97, 64, 0, 95, 88, 100, 72];

function format(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function HeroExamPreview() {
  const reduce = useReducedMotion();
  const [seconds, setSeconds] = useState(19 * 60 + 42);
  const [picked, setPicked] = useState(reduce ? 1 : -1);

  useEffect(() => {
    if (reduce) return undefined;
    const tick = window.setInterval(() => setSeconds((value) => (value > 0 ? value - 1 : 19 * 60 + 42)), 1000);
    const pick = window.setTimeout(() => setPicked(1), 2200);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(pick);
    };
  }, [reduce]);

  return (
    <div className="relative mx-auto w-full max-w-xl" aria-hidden="true">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-brand-500/25 via-violet-500/10 to-accent-500/20 blur-2xl" />
      <m.div
        initial={{ opacity: 0, y: 24, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        style={{ transformPerspective: 1200 }}
        className="overflow-hidden rounded-3xl border border-fg/10 bg-surface shadow-lift"
      >
        <div className="flex items-center gap-3 border-b border-fg/10 px-4 py-3">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-fg">Reading · Passage 1</p>
            <p className="truncate text-[11px] text-fg-subtle">Questions 1–13</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-fg/5 px-2.5 py-1 text-xs font-bold tabular text-fg">
            <Clock3 size={13} /> {format(seconds)}
          </span>
        </div>

        <div className="grid grid-cols-[1.15fr_1fr]">
          <div className="space-y-2 border-r border-fg/10 p-4">
            <div className="mb-3 h-3 w-2/3 rounded-full bg-fg/20" />
            {LINES.map((width, index) =>
              width ? (
                <div key={index} className="relative h-2 rounded-full bg-fg/10" style={{ width: `${width}%` }}>
                  {index === 3 && (
                    <m.span
                      className="absolute inset-y-[-3px] left-[18%] rounded bg-amber-300/70 dark:bg-amber-400/40"
                      initial={{ width: 0 }}
                      animate={{ width: "46%" }}
                      transition={{ duration: 0.9, delay: 1.1, ease: "easeOut" }}
                    />
                  )}
                </div>
              ) : (
                <div key={index} className="h-2" />
              ),
            )}
          </div>

          <div className="space-y-3 p-4">
            <div className="flex items-start gap-2">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded bg-brand-500 text-[10px] font-bold text-white">1</span>
              <div className="w-full space-y-1.5 pt-0.5">
                <div className="h-2 w-full rounded-full bg-fg/15" />
                <div className="h-2 w-3/4 rounded-full bg-fg/15" />
              </div>
            </div>
            <div className="space-y-1.5">
              {OPTIONS.map((option, index) => (
                <m.div
                  key={option}
                  animate={picked === index ? { scale: [1, 1.03, 1] } : {}}
                  transition={{ duration: 0.35 }}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors duration-300 ${picked === index ? "border-brand-500 bg-brand-500/10 text-ink-brand" : "border-fg/10 text-fg-subtle"}`}
                >
                  {option}
                  {picked === index && <Check size={12} />}
                </m.div>
              ))}
            </div>
            <div className="flex items-start gap-2 opacity-60">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded bg-fg/10 text-[10px] font-bold text-fg-muted">2</span>
              <div className="w-full space-y-1.5 pt-0.5">
                <div className="h-2 w-full rounded-full bg-fg/15" />
                <div className="h-2 w-1/2 rounded-full bg-fg/15" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-hidden border-t border-fg/10 px-4 py-2.5">
          {Array.from({ length: 13 }, (_, index) => (
            <span
              key={index}
              className={`grid h-6 min-w-6 place-items-center rounded-md text-[10px] font-bold ${index === 0 && picked === 1 ? "bg-brand-500 text-white" : index === 4 ? "bg-accent-500/15 text-ink-orange" : "bg-fg/5 text-fg-subtle"}`}
            >
              {index === 4 ? <Flag size={10} /> : index + 1}
            </span>
          ))}
        </div>
      </m.div>

      <m.div
        initial={{ opacity: 0, x: 20, y: 10 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 0.6, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="absolute -bottom-6 -left-2 rounded-2xl border border-fg/10 bg-surface/95 px-4 py-3 shadow-lift backdrop-blur sm:-left-8"
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">Instant result</p>
        <p className="font-display text-2xl font-extrabold text-fg">
          11<span className="text-base text-fg-subtle">/13</span>
          <span className="ml-2 text-sm font-bold text-ink-success">85%</span>
        </p>
      </m.div>
    </div>
  );
}
