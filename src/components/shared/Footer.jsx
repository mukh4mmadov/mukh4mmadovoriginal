"use client";

import Link from "next/link";
import { LifeBuoy, Send } from "lucide-react";
import { requestHelpDialog } from "@/lib/help-dialog";

const COLUMNS = [
  {
    title: "Practice",
    links: [
      { href: "/reading", label: "Reading" },
      { href: "/listening", label: "Listening" },
      { href: "/writing", label: "Writing" },
      { href: "/full-mock", label: "Full mock test" },
      { href: "/readingmock", label: "Reading mock" },
    ],
  },
  {
    title: "Improve",
    links: [
      { href: "/review", label: "Review mistakes" },
      { href: "/vocabulary", label: "Vocabulary" },
      { href: "/statistics", label: "Statistics" },
      { href: "/achievements", label: "Achievements" },
      { href: "/band-calculator", label: "Band calculator" },
    ],
  },
  {
    title: "Project",
    links: [
      { href: "/changelog", label: "Changelog" },
      { href: "/roadmap", label: "Roadmap" },
      { href: "/contact", label: "Contact" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="ielts-site-footer mt-16 border-t border-fg/10 bg-surface/60">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-xl">
              <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8" />
              <span className="font-display text-lg font-extrabold tracking-tight text-fg">
                Mukh4mmadov<span className="text-ink-brand"> IELTS</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-fg-subtle">
              Free IELTS Academic practice in an exam-style screen, with instant marking and progress tracking.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={(event) => requestHelpDialog(event.currentTarget)} className="chip transition hover:border-fg/20 hover:text-fg">
                <LifeBuoy size={14} aria-hidden="true" /> Help
              </button>
              <a href="https://t.me/mukh4mmadov" target="_blank" rel="noopener noreferrer" className="chip transition hover:border-fg/20 hover:text-fg">
                <Send size={14} aria-hidden="true" /> Telegram
              </a>
            </div>
          </div>
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-fg-faint">{column.title}</p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-fg-muted transition hover:text-fg">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-4 border-t border-fg/10 pt-6 text-xs text-fg-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Mukh4mmadov IELTS. Unofficial practice material, not affiliated with IELTS.</p>
          <nav aria-label="Legal information" className="flex gap-5">
            <Link href="/privacy" className="hover:text-fg">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-fg">Terms of Use</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
