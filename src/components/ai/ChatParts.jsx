"use client";

import { Bot, Copy, RotateCcw, Send, Sparkles, User } from "lucide-react";

const PERSONALITIES = [
  { id: "friendly", label: "😊 Friendly", active: "border-emerald-500/50 bg-emerald-500/15 text-ink-success" },
  { id: "strict", label: "📋 Strict", active: "border-cyan-500/50 bg-cyan-500/15 text-ink-info" },
  { id: "savage", label: "😈 Savage", active: "border-brand-500/50 bg-brand-500/15 text-ink-brand" },
];

export function PersonalityPicker({ value, onChange }) {
  return (
    <div className="border-b border-fg/10 p-3">
      <p id="coach-personality-label" className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">Coach personality</p>
      <div className="flex gap-1.5" role="group" aria-labelledby="coach-personality-label">
        {PERSONALITIES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={value === item.id}
            onClick={() => onChange(item.id)}
            className={`min-h-9 flex-1 rounded-lg border px-2 text-xs font-semibold transition ${value === item.id ? item.active : "border-fg/10 bg-fg/5 text-fg-subtle hover:bg-fg/10 hover:text-fg-muted"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ChatWelcome({ suggestions, onPick, disabled }) {
  return (
    <div className="py-6 text-center">
      <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-500/10 text-ink-brand">
        <Sparkles size={28} aria-hidden="true" />
      </span>
      <h3 className="mb-2 text-base font-semibold text-fg">Welcome to AI Reading Coach</h3>
      <p className="mx-auto mb-6 max-w-[240px] text-sm leading-relaxed text-fg-subtle">Ask me anything about the passage, questions, or IELTS strategies.</p>
      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-fg-faint">Try asking:</p>
      <div className="space-y-2">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion.label}
            type="button"
            onClick={() => onPick(suggestion.prompt)}
            disabled={disabled}
            className="group w-full rounded-xl border border-fg/10 bg-fg/5 px-4 py-3 text-left text-sm text-fg-muted transition hover:border-brand-500/30 hover:bg-fg/10 hover:text-fg disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="mr-2 text-lg" aria-hidden="true">{suggestion.icon}</span>
            <span className="inline-block transition-transform group-hover:translate-x-1">{suggestion.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Avatar({ role }) {
  return role === "assistant" ? (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-500/15 text-ink-brand"><Bot size={16} aria-hidden="true" /></span>
  ) : (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-fg/10 text-fg-subtle"><User size={16} aria-hidden="true" /></span>
  );
}

export function ChatMessage({ message, html, copied, onCopy, onRegenerate, streaming = false }) {
  const mine = message.role === "user";
  return (
    <div className={`flex gap-3 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && <Avatar role="assistant" />}
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${mine ? "bg-brand-500/15 text-ink-brand" : "bg-fg/5 text-fg"}`}>
        <div className="text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />
        {streaming && <span className="ml-1 inline-block h-5 w-0.5 animate-blink bg-brand-400" aria-hidden="true" />}
        {!mine && !streaming && (
          <div className="mt-2 flex gap-3 border-t border-fg/10 pt-2">
            <button type="button" onClick={onCopy} className="flex items-center gap-1 text-xs text-fg-subtle transition hover:text-fg" title="Copy message">
              <Copy size={12} aria-hidden="true" /> {copied ? "Copied!" : "Copy"}
            </button>
            {onRegenerate && (
              <button type="button" onClick={onRegenerate} className="flex items-center gap-1 text-xs text-fg-subtle transition hover:text-fg" title="Regenerate response">
                <RotateCcw size={12} aria-hidden="true" /> Regenerate
              </button>
            )}
          </div>
        )}
      </div>
      {mine && <Avatar role="user" />}
    </div>
  );
}

export function ChatError({ message, needsSignIn, canRetry, attempt, onRetry }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3">
      <p className="mb-2 text-sm text-ink-danger">{message}</p>
      {needsSignIn ? (
        <a href="/login" className="text-xs font-semibold text-ink-brand underline">Sign in with Google</a>
      ) : canRetry && (
        <button type="button" onClick={onRetry} className="text-xs text-ink-danger underline">Retry (Attempt {attempt}/3)</button>
      )}
    </div>
  );
}

export function ChatComposer({ inputRef, value, onChange, onKeyDown, onSend, disabled }) {
  return (
    <div className="shrink-0 border-t border-fg/10 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="flex gap-2">
        <textarea
          ref={inputRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask about this passage…"
          aria-label="Ask the AI Reading Coach about this passage"
          disabled={disabled}
          rows={1}
          className="flex-1 resize-none rounded-xl border border-fg/15 bg-fg/5 px-4 py-3 text-sm text-fg placeholder:text-fg-faint focus:border-brand-500/60 focus:outline-none disabled:opacity-50"
          style={{ minHeight: "48px", maxHeight: "120px" }}
        />
        <button
          type="button"
          onClick={onSend}
          disabled={!value.trim() || disabled}
          className="rounded-xl bg-brand-500 px-4 py-3 text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          <Send size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
