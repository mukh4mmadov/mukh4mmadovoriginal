import Link from "next/link";
import { ArrowLeft, Shuffle } from "lucide-react";
import FullMockPicker from "@/components/reading/FullMockPicker";
import { getMockBand, hasUsedFullMockVariant } from "@/lib/reading/mock-test";

const capitalize = (value) => `${value[0].toUpperCase()}${value.slice(1)}`;

function bandText(rawScore) {
  const band = getMockBand(Number(rawScore));
  return band == null ? "estimate unavailable" : Number(band).toFixed(1);
}

function MockHistory({ history, accountUserId, cloud, onSync, onOpen }) {
  return (
    <section className="mt-8 border-t border-fg/10 pt-5">
      <h2 className="font-bold text-fg">Saved mock history</h2>
      <p className="mt-1 text-sm text-fg-subtle">
        {accountUserId
          ? "Account mock history syncs across your signed-in devices."
          : "Guest results stay in this browser. Sign in, then choose sync to move these results to your account."}
      </p>
      {!accountUserId && (
        <Link href="/login?next=%2Freadingmock" className="mt-2 inline-block text-sm text-ink-brand underline">
          Sign in to sync your history
        </Link>
      )}
      {accountUserId && cloud.loaded && cloud.importNeeded && (
        <button type="button" disabled={cloud.saving} onClick={onSync} className="mt-3 min-h-10 rounded-lg border border-brand-300/30 px-4 text-sm font-semibold text-ink-brand disabled:opacity-50">
          {cloud.saving ? "Saving…" : "Save browser results to my account"}
        </button>
      )}
      {cloud.message && <p role="status" className="mt-2 text-sm text-fg-muted">{cloud.message}</p>}
      <div className="mt-3 space-y-2">
        {history.slice(0, 5).map((item) => (
          <button type="button" key={item.id} onClick={() => onOpen(item)} className="block w-full rounded-lg bg-fg/5 p-3 text-left text-sm text-fg-muted hover:bg-fg/10">
            {new Date(item.completedAt).toLocaleString()} · {item.rawScore}/40 · approximate band {bandText(item.rawScore)} · Review results
          </button>
        ))}
      </div>
    </section>
  );
}

export default function MockIntro({
  fullMock,
  variants,
  selectedVariant,
  onSelectVariant,
  passages,
  history,
  selectedMockNumber,
  startError,
  savedDraft,
  onStart,
  accountUserId,
  cloud,
  onSync,
  onOpenResult,
  children,
}) {
  const selectedUsed = hasUsedFullMockVariant(selectedVariant, history);
  return (
    <main className="mock-experience min-h-screen bg-canvas px-4 py-12 text-fg sm:px-6">
      {fullMock ? (
        <Link href="/full-mock" className="inline-flex items-center gap-2 text-sm text-ink-brand">
          <ArrowLeft size={16} aria-hidden="true" />Full mock · Part 2 of 3: Reading
        </Link>
      ) : (
        <>
          <Link href="/reading" className="inline-flex items-center gap-2 text-sm text-ink-brand">
            <ArrowLeft size={16} aria-hidden="true" />Passage practice
          </Link>
          <Link href="/full-mock" className="ml-4 inline-flex items-center gap-1 text-sm text-fg-subtle underline hover:text-fg">
            Want all three parts? Take a full IELTS mock
          </Link>
        </>
      )}

      <section className="mt-5 rounded-3xl border border-fg/10 bg-surface p-6 shadow-card sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-ink-brand">IELTS Reading</p>
        <h1 className="mt-3 font-display text-4xl font-black tracking-tight text-fg">Reading mock test</h1>
        <p className="mt-3 max-w-2xl text-fg-muted">
          Three passages · 40 questions · 60 minutes. The timer cannot be paused.
        </p>
        <p className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl bg-brand-500/10 px-3 py-2 text-sm font-semibold text-ink-brand">
          <Shuffle size={16} aria-hidden="true" />
          {savedDraft ? `Mock ${selectedMockNumber} is in progress` : fullMock ? `Mock ${selectedMockNumber} was chosen for this full mock` : `Mock ${selectedMockNumber} of ${variants.length} · ${selectedUsed ? "you have taken this one before" : "you haven't taken this one yet"}`}
        </p>
        {!fullMock && !savedDraft && variants.length > 1 && (
          <details className="mt-4 rounded-2xl border border-fg/10 p-4">
            <summary className="cursor-pointer text-sm font-semibold text-fg">Choose a different mock</summary>
            <FullMockPicker variants={variants} selectedVariantId={selectedVariant?.id} history={history} onSelect={onSelectVariant} />
          </details>
        )}

        <div className="mt-7 grid gap-3 sm:grid-cols-3">
          {passages.map((passage, index) => (
            <article key={passage.slug} className="rounded-2xl border border-fg/10 bg-canvas/40 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-brand">
                Passage {index + 1} · {passage.difficulty ? capitalize(passage.difficulty) : `Passage ${index + 1}`}
              </p>
              <h2 className="mt-2 font-semibold text-fg">{passage.title}</h2>
              <p className="mt-2 text-sm text-fg-subtle">{passage.questionGroups.flatMap((group) => group.questions).length} questions</p>
            </article>
          ))}
        </div>

        <p className="mt-6 text-sm text-fg-subtle">Before starting: this is a 60-minute test. Switching tabs will not submit your answers; the timer continues running.</p>
        {startError && <p role="alert" className="mt-4 rounded-lg border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-ink-danger">{startError}</p>}
        {savedDraft && (
          <button type="button" onClick={() => onStart(true)} className="mr-3 mt-6 min-h-12 rounded-xl border border-brand-300/40 px-5 font-semibold text-ink-brand">
            Resume saved mock
          </button>
        )}
        <button type="button" onClick={() => onStart(false)} className="mt-6 min-h-12 rounded-xl bg-brand-500 px-6 font-bold text-white hover:bg-brand-600">
          Start Mock {selectedMockNumber} - 60 minutes
        </button>

        {!fullMock && history.length > 0 && <MockHistory history={history} accountUserId={accountUserId} cloud={cloud} onSync={onSync} onOpen={onOpenResult} />}
      </section>
      {children}
    </main>
  );
}
