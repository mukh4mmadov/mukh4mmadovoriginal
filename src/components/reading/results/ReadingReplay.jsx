import { History } from "lucide-react";

function describeEvent(event) {
  switch (event.type) {
    case "opened":
      return "Opened the test";
    case "highlighted":
      return `Highlighted "${event.text}"`;
    case "highlight_removed":
      return `Removed highlight from "${event.text}"`;
    case "answered":
      return `Answered Question ${event.questionNumber}`;
    case "answer_changed":
      return `Changed Question ${event.questionNumber} from ${event.oldAnswer} to ${event.newAnswer}`;
    case "question_skipped":
      return `Skipped Question ${event.questionNumber}`;
    case "question_returned":
      return `Returned to Question ${event.questionNumber}`;
    case "submitted":
      return "Submitted the test";
    default:
      return "Unknown event";
  }
}

function elapsedLabel(timestamp, start) {
  const elapsed = Math.floor((timestamp - start) / 1000);
  return `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
}

export default function ReadingReplay({ events }) {
  if (!events.length) return null;
  const start = events[0].timestamp;
  return (
    <div className="mb-8 rounded-3xl border border-fg/10 bg-surface p-6 shadow-card">
      <div className="mb-4 flex items-center gap-3">
        <History size={20} className="text-ink-brand" aria-hidden="true" />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-ink-brand">Reading Replay</p>
          <p className="text-sm text-fg-subtle">Review your test timeline and reading behavior</p>
        </div>
      </div>
      <div className="custom-scrollbar max-h-96 space-y-2 overflow-y-auto">
        {events.map((event, index) => (
          <div key={index} className="flex items-center gap-4 rounded-xl border border-fg/5 bg-fg/[0.02] px-4 py-3 transition hover:bg-fg/[0.05]">
            <span className="w-16 shrink-0 font-mono text-xs text-fg-muted">{elapsedLabel(event.timestamp, start)}</span>
            <span className="text-sm text-fg-muted">{describeEvent(event)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
