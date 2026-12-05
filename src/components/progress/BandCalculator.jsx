"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calculator } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { BAND_OPTIONS, calculateBands } from "@/lib/progress/band-calculator.mjs";

const card = "rounded-[var(--radius-card)] border border-fg/10 bg-surface p-5 shadow-card sm:p-6";
const formatBand = (band) => (Number.isInteger(band) ? `${band}.0` : String(band));

function RawField({ id, label, hint, value, onChange, part }) {
  const message = part.state === "invalid" ? "Enter a whole number from 0 to 40." : part.state === "low" ? "Below band 4.0 on the usual table." : "";
  return (
    <div className={card}>
      <label htmlFor={id} className="block text-lg font-semibold text-fg">{label}</label>
      <p className="mt-1 text-sm text-fg-muted">{hint}</p>
      <input id={id} type="number" inputMode="numeric" min="0" max="40" step="1" value={value} onChange={(event) => onChange(event.target.value)} placeholder="0–40" aria-describedby={`${id}-result`} aria-invalid={part.state === "invalid"} className="input-field mt-3" />
      <p id={`${id}-result`} aria-live="polite" className={`mt-3 text-sm ${part.state === "invalid" ? "text-ink-danger" : "text-fg-muted"}`}>
        {part.state === "ok" ? <>Band <strong className="text-lg text-fg">{formatBand(part.band)}</strong></> : message || "Enter your number of correct answers."}
      </p>
    </div>
  );
}

function BandSelect({ id, label, value, onChange }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm text-fg-muted">{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="input-field mt-1">
        <option value="">Not set</option>
        {BAND_OPTIONS.map((band) => <option key={band} value={band}>{formatBand(band)}</option>)}
      </select>
    </div>
  );
}

export default function BandCalculator() {
  const [values, setValues] = useState({ reading: "", listening: "", writingTask1: "", writingTask2: "", speaking: "" });
  const set = (key) => (value) => setValues((current) => ({ ...current, [key]: value }));
  const result = useMemo(() => calculateBands(values), [values]);
  const { parts } = result;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 lg:pt-12">
      <PageHeader eyebrow="Tools" icon={Calculator} title="IELTS Academic band calculator" description="Turn your Reading and Listening correct answers into a band, add Writing and Speaking, and see your overall band. Nothing is saved or sent anywhere." />

      <div className="grid gap-6 md:grid-cols-2">
        <RawField id="band-reading" label="Reading" hint="Correct answers out of 40, Academic." value={values.reading} onChange={set("reading")} part={parts.reading} />
        <RawField id="band-listening" label="Listening" hint="Correct answers out of 40." value={values.listening} onChange={set("listening")} part={parts.listening} />

        <div className={card}>
          <h2 className="text-lg font-semibold text-fg">Writing</h2>
          <p className="mt-1 text-sm text-fg-muted">Task 2 counts twice as much as Task 1.</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <BandSelect id="band-task1" label="Task 1 band" value={values.writingTask1} onChange={set("writingTask1")} />
            <BandSelect id="band-task2" label="Task 2 band" value={values.writingTask2} onChange={set("writingTask2")} />
          </div>
          <p aria-live="polite" className="mt-3 text-sm text-fg-muted">
            {parts.writing.state === "ok" ? <>Writing band <strong className="text-lg text-fg">{formatBand(parts.writing.band)}</strong></> : parts.writing.state === "partial" ? "Choose both tasks to get a Writing band." : "Choose your Task 1 and Task 2 bands."}
          </p>
        </div>

        <div className={card}>
          <h2 className="text-lg font-semibold text-fg">Speaking</h2>
          <p className="mt-1 text-sm text-fg-muted">Your band from a teacher or a real test.</p>
          <div className="mt-3"><BandSelect id="band-speaking" label="Speaking band" value={values.speaking} onChange={set("speaking")} /></div>
        </div>
      </div>

      <section aria-labelledby="overall-title" className={`${card} mt-6`}>
        <h2 id="overall-title" className="text-xl font-bold text-fg">Overall band</h2>
        <div aria-live="polite" className="mt-3">
          {result.overall != null ? (
            <p className="text-fg-muted"><span className="font-display text-5xl font-extrabold text-fg">{formatBand(result.overall)}</span> is the average of your four skills, rounded to the nearest half band.</p>
          ) : (
            <p className="text-fg-muted">
              {result.lowCount > 0 ? "One score is below band 4.0, so an overall band can't be worked out here." : `Fill in all four skills to get your overall band (${result.knownCount} of 4 done).`}
              {result.partialOverall != null && <> The average of the {result.knownCount} skills so far would be <strong className="text-fg">{formatBand(result.partialOverall)}</strong>.</>}
            </p>
          )}
        </div>
        <p className="mt-4 text-sm leading-6 text-fg-subtle">Reading and Listening bands use the usual Academic conversion table. Real tests can differ by a mark or so between versions, so treat the result as an estimate. The overall band is the average of the four skills; .25 rounds up to the next half band and .75 up to the next whole band.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/readingmock" className="btn-primary">Take a Reading mock <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link href="/listening" className="btn-secondary">Try a Listening test</Link>
          <Link href="/writing" className="btn-secondary">Practise Writing</Link>
        </div>
      </section>
    </main>
  );
}
