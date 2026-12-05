"use client";

import { useState } from "react";
import { FileText } from "lucide-react";

function Segment({ segment, missed }) {
  if (!segment.questions) return segment.text;
  const wrong = segment.questions.some((number) => missed.has(number));
  return (
    <>
      <mark className={`rounded px-0.5 text-fg ${wrong ? "bg-rose-400/25" : "bg-amber-300/35"}`}>{segment.text}</mark>
      <sup className={`ml-0.5 text-[11px] font-bold ${wrong ? "text-ink-danger" : "text-ink-warning"}`}>
        {segment.questions.map((number) => `Q${number}`).join(", ")}
      </sup>
    </>
  );
}

export default function ListeningTranscript({ slug, missed }) {
  const [state, setState] = useState({ status: "idle", parts: [] });
  const [part, setPart] = useState(1);
  const missedSet = new Set(missed);

  async function load() {
    setState({ status: "loading", parts: [] });
    try {
      const response = await fetch(`/listening/${slug}/transcript`);
      if (!response.ok) throw new Error(`Transcript request failed with ${response.status}`);
      const data = await response.json();
      setState({ status: "ready", parts: data.parts || [] });
    } catch {
      setState({ status: "error", parts: [] });
    }
  }

  const current = state.parts.find((item) => item.part === part);
  const hasMarks = state.parts.some((item) => item.lines.some((line) => line.segments.some((segment) => segment.questions)));

  return (
    <section className="mt-10 rounded-3xl border border-fg/10 bg-surface p-5 shadow-card sm:p-6" aria-labelledby="listening-transcript-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="listening-transcript-title" className="text-xl font-bold text-fg">Transcript</h2>
          <p className="mt-1 text-sm text-fg-muted">Read what the speakers said and find the words you missed.</p>
        </div>
        {state.status !== "ready" && (
          <button type="button" onClick={load} disabled={state.status === "loading"} className="btn-secondary">
            <FileText size={16} aria-hidden="true" />
            {state.status === "loading" ? "Loading…" : "Show transcript"}
          </button>
        )}
      </div>

      {state.status === "error" && (
        <p role="alert" className="mt-4 text-sm text-ink-danger">The transcript could not be loaded. Check your connection and try again.</p>
      )}

      {state.status === "ready" && (
        <>
          <div role="group" aria-label="Transcript part" className="mt-5 flex flex-wrap gap-2">
            {state.parts.map((item) => (
              <button
                key={item.part}
                type="button"
                aria-pressed={part === item.part}
                onClick={() => setPart(item.part)}
                className={`min-h-10 rounded-full border px-4 text-sm ${part === item.part ? "border-brand-400 bg-brand-500/15 text-fg" : "border-fg/10 text-fg-muted"}`}
              >
                Part {item.part}
              </button>
            ))}
          </div>
          {hasMarks && (
            <p className="mt-3 text-xs text-fg-subtle">
              Highlighted words are where an answer is heard. Red highlights are questions you got wrong or skipped.
            </p>
          )}
          <ol className="mt-4 space-y-3 text-[15px] leading-7 text-fg-muted">
            {(current?.lines || []).map((line, index) => (
              <li key={index} className="flex flex-col sm:flex-row sm:gap-3">
                <span className={`shrink-0 text-xs tabular text-fg-faint sm:w-24 sm:pt-1.5 ${line.time ? "" : "hidden sm:block"}`}>{line.time}</span>
                <p className="min-w-0 flex-1">
                  {line.speaker && <b className="mr-1 text-fg">{line.speaker}:</b>}
                  {line.segments.map((segment, segmentIndex) => <Segment key={segmentIndex} segment={segment} missed={missedSet} />)}
                </p>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
