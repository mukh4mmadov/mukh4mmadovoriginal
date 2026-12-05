import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CalendarCheck,
  ClipboardCheck,
  Gauge,
  Headphones,
  Highlighter,
  ListChecks,
  NotebookPen,
  PenLine,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";
import readingTestsModule from "@/data/readingTests_new";
import listeningTests from "@/data/listeningTests";
import writingTasks from "@/data/writingTasks";
import HeroExamPreview from "@/components/landing/HeroExamPreview";
import { CountUp, Reveal, Stagger, StaggerItem } from "@/components/motion/Motion";

export const metadata = {
  title: { absolute: "Mukh4mmadov IELTS | Free IELTS Academic Practice" },
  description:
    "Free IELTS Academic practice: timed Reading passages, Listening tests and Writing tasks in an exam-style screen, with instant marking, AI writing feedback and progress tracking.",
  alternates: { canonical: "/" },
};

const readingTests = readingTestsModule?.readingTests || [];
const questionCount = readingTests.reduce(
  (total, test) =>
    total + (test.passages || []).reduce((sum, passage) => sum + (passage.questionGroups || []).reduce((groups, group) => groups + (group.questions?.length || 0), 0), 0),
  0,
);

const STATS = [
  { value: readingTests.length, label: "Reading passages" },
  { value: questionCount, label: "Reading questions" },
  { value: listeningTests.length, label: "Listening tests" },
  { value: writingTasks.length, label: "Writing tasks" },
];

const SKILLS = [
  {
    href: "/reading",
    icon: BookOpen,
    title: "Reading",
    tone: "from-brand-500/20 to-brand-500/0 text-ink-brand",
    body: "Timed passages with True/False/Not Given, Yes/No/Not Given, matching headings, sentence completion and multiple choice. Highlight the text, flag questions and see the evidence for answers.",
    points: ["20-minute passages", "Full 60-minute mock", "Drills by question type"],
  },
  {
    href: "/listening",
    icon: Headphones,
    title: "Listening",
    tone: "from-violet-500/20 to-violet-500/0 text-ink-violet",
    body: "Four-part tests with exam mode, where the recording plays once, or practice mode with pause, rewind and speed control.",
    points: ["Exam and practice modes", "Answers checked instantly", "Approximate band"],
  },
  {
    href: "/writing",
    icon: PenLine,
    title: "Writing",
    tone: "from-accent-500/20 to-accent-500/0 text-ink-orange",
    body: "Task 1 and Task 2 with a live word count and timer. Signed-in learners get AI feedback on the four official criteria.",
    points: ["Line-by-line corrections", "Band 8+ rewrite", "Personal study plan"],
  },
  {
    href: "/full-mock",
    icon: ClipboardCheck,
    title: "Mock tests",
    tone: "from-emerald-500/20 to-emerald-500/0 text-ink-success",
    body: "Listening, Reading and Writing in exam-day order, with a band for each part and an estimated overall band.",
    points: ["Exam-day order", "Band for each part", "Saved to your history"],
  },
];

const STEPS = [
  { icon: Timer, title: "Practise under real timing", body: "A clean, computer-delivered exam screen with a timer, question navigator and highlighter." },
  { icon: Gauge, title: "Get marked instantly", body: "Every answer is checked the moment you submit, with the passage evidence and an approximate band." },
  { icon: RotateCcw, title: "Fix your weak spots", body: "Mistakes go to a review queue, new words to your notebook, and your statistics show what to work on next." },
];

const EXTRAS = [
  { icon: Highlighter, title: "Highlighter and notes", body: "Mark key phrases in the passage, just like on paper." },
  { icon: ListChecks, title: "Review queue", body: "Questions you missed or skipped are saved to revisit." },
  { icon: NotebookPen, title: "Vocabulary notebook", body: "Save words from passages and review them later." },
  { icon: CalendarCheck, title: "Exam plan", body: "Set your exam date and target band for a daily focus list." },
];

export default function LandingPage() {
  return (
    <main className="overflow-x-clip">
      <section className="relative">
        <div className="bg-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-14 px-4 pb-20 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:px-8 lg:pb-28">
          <div>
            <p className="animate-fade-in inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-500/10 px-3 py-1 text-xs font-semibold text-ink-brand">
              <Sparkles size={13} aria-hidden="true" /> Free · IELTS Academic
            </p>
            <h1 className="animate-slide-up mt-6 font-display text-[2.6rem] font-extrabold leading-[1.05] tracking-tight text-fg sm:text-6xl">
              Practise IELTS like it&apos;s <span className="gradient-text">exam day</span>.
            </h1>
            <p className="animate-slide-up mt-6 max-w-xl text-lg leading-8 text-fg-muted [animation-delay:80ms]">
              Timed Reading, Listening and Writing practice in an exam-style screen, with instant marking, AI writing feedback and progress you can actually see.
            </p>
            <div className="animate-slide-up mt-8 flex flex-col gap-3 sm:flex-row [animation-delay:160ms]">
              <Link href="/reading" className="btn-primary !min-h-12 !px-6 text-base">
                Start practising <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link href="/full-mock" className="btn-secondary !min-h-12 !px-6 text-base">
                Take a full mock
              </Link>
            </div>
            <p className="animate-fade-in mt-5 flex items-center gap-2 text-sm text-fg-subtle [animation-delay:240ms]">
              <ShieldCheck size={16} className="text-ink-success" aria-hidden="true" />
              No payment, no trial. Sign in with Google only to save progress and use AI feedback.
            </p>
          </div>
          <HeroExamPreview />
        </div>
      </section>

      <section aria-label="Practice library" className="border-y border-fg/10 bg-surface/60">
        <Stagger as="dl" className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
          {STATS.map((stat) => (
            <StaggerItem key={stat.label} className="flex flex-col-reverse items-center text-center">
              <dt className="mt-1 text-sm text-fg-subtle">{stat.label}</dt>
              <dd className="font-display text-4xl font-extrabold tracking-tight text-fg">
                <CountUp value={stat.value} />
              </dd>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28" aria-labelledby="skills-title">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">One place for the whole test</p>
          <h2 id="skills-title" className="mt-3 font-display text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">
            Every Academic skill, in the format you&apos;ll meet on test day
          </h2>
        </Reveal>
        <Stagger className="mt-12 grid gap-5 md:grid-cols-2">
          {SKILLS.map(({ href, icon: Icon, title, tone, body, points }) => (
            <StaggerItem key={href}>
              <Link href={href} className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-fg/10 bg-surface p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:border-fg/20 hover:shadow-lift sm:p-8">
                <div className={`pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gradient-to-br ${tone.split(" ").slice(0, 2).join(" ")} blur-2xl transition-opacity duration-500 group-hover:opacity-100 opacity-70`} aria-hidden="true" />
                <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-fg/5 ${tone.split(" ")[2]}`}>
                  <Icon size={24} aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold text-fg">{title}</h3>
                <p className="mt-2 flex-1 leading-7 text-fg-muted">{body}</p>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {points.map((point) => (
                    <li key={point} className="chip">{point}</li>
                  ))}
                </ul>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-brand">
                  Open {title.toLowerCase()} <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="border-y border-fg/10 bg-surface/60" aria-labelledby="steps-title">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">How it works</p>
            <h2 id="steps-title" className="mt-3 font-display text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">Practise, check, improve. Every day.</h2>
          </Reveal>
          <Stagger as="ol" className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, body }, index) => (
              <StaggerItem as="li" key={title} className="relative rounded-3xl border border-fg/10 bg-canvas/60 p-6">
                <span className="absolute right-6 top-5 font-display text-5xl font-extrabold text-fg/[0.07]" aria-hidden="true">0{index + 1}</span>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-500 text-white shadow-glow">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-fg">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-fg-muted">{body}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-28" aria-labelledby="ai-title">
        <Reveal>
          <p className="eyebrow">AI feedback, clearly labelled</p>
          <h2 id="ai-title" className="mt-3 font-display text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">An examiner&apos;s eye on your writing</h2>
          <p className="mt-4 leading-7 text-fg-muted">
            Submit a Writing task and get an estimated band for each official criterion, sentence corrections, a Band 8+ version of your answer and a short study plan. The AI Coach answers questions about passages and your mistakes.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-fg-muted">
            <li className="flex gap-3"><BrainCircuit size={18} className="mt-0.5 shrink-0 text-ink-brand" aria-hidden="true" /> Available to signed-in learners, with a fair daily limit so it stays free for everyone.</li>
            <li className="flex gap-3"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-ink-success" aria-hidden="true" /> Results are practice estimates, not official IELTS scores.</li>
          </ul>
          <Link href="/writing" className="btn-primary mt-8">
            Try a Writing task <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </Reveal>
        <Reveal delay={0.1} className="relative">
          <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-tr from-accent-500/15 via-transparent to-brand-500/20 blur-2xl" aria-hidden="true" />
          <div className="rounded-3xl border border-fg/10 bg-surface p-5 shadow-lift sm:p-6" aria-hidden="true">
            <div className="flex items-center gap-4 rounded-2xl border border-brand-500/20 bg-brand-500/10 p-4">
              <div className="text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-brand">Estimated band</p>
                <p className="font-display text-4xl font-extrabold text-fg">6.5</p>
              </div>
              <p className="text-sm leading-6 text-fg-muted">A clear position with relevant ideas. Linking is repetitive and some complex sentences contain errors.</p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                ["Task Response", "7.0"],
                ["Coherence & Cohesion", "6.0"],
                ["Lexical Resource", "6.5"],
                ["Grammar", "6.0"],
              ].map(([label, band]) => (
                <div key={label} className="rounded-xl border border-fg/10 p-3">
                  <p className="text-xs text-fg-subtle">{label}</p>
                  <p className="mt-1 font-display text-xl font-bold text-fg">{band}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-xl bg-fg/[0.04] p-3 text-sm">
              <p className="text-ink-danger line-through decoration-rose-400/60">People is more busy than before.</p>
              <p className="mt-1 text-ink-success">People are busier than they used to be.</p>
            </div>
            <p className="mt-3 text-center text-[11px] text-fg-faint">Example layout of a feedback report</p>
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8" aria-labelledby="extras-title">
        <Reveal>
          <h2 id="extras-title" className="font-display text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">Built for steady progress</h2>
        </Reveal>
        <Stagger className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EXTRAS.map(({ icon: Icon, title, body }) => (
            <StaggerItem key={title} className="rounded-2xl border border-fg/10 bg-surface p-5 shadow-card">
              <Icon size={20} className="text-ink-brand" aria-hidden="true" />
              <h3 className="mt-3 font-semibold text-fg">{title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-fg-subtle">{body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="px-4 pb-24 sm:px-6 lg:px-8">
        <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-600 via-brand-500 to-violet-600 px-6 py-14 text-center shadow-glow sm:px-12">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
          <h2 className="relative font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Your next practice test is one click away</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/80">Start without an account. Sign in later and your results from this browser can be saved to it.</p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/reading" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-brand-700 transition hover:-translate-y-px hover:bg-brand-50">
              Start practising <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/login" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 px-6 font-semibold text-white transition hover:bg-white/10">
              Sign in
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
