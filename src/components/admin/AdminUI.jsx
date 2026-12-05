"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3, ClipboardList, FileText, Headphones, LayoutDashboard, Map, Megaphone, MessageSquare, PenLine, Trophy, Users,
} from "lucide-react";

export const ADMIN_NAV = [
  { items: [{ name: "Dashboard", href: "/admin", icon: LayoutDashboard }] },
  {
    label: "Learners",
    items: [
      { name: "Users", href: "/admin/users", icon: Users },
      { name: "Support inbox", href: "/admin/support", icon: MessageSquare, badge: "support" },
    ],
  },
  {
    label: "Results",
    items: [
      { name: "Reading mocks", href: "/admin/readingmock-results", icon: ClipboardList },
      { name: "Listening", href: "/admin/listening-results", icon: Headphones },
      { name: "Writing", href: "/admin/writing", icon: PenLine },
      { name: "Full mocks", href: "/admin/full-mocks", icon: Trophy },
    ],
  },
  {
    label: "Site",
    items: [
      { name: "Announcements", href: "/admin/announcements", icon: Megaphone },
      { name: "Leaderboard", href: "/admin/leaderboard", icon: Trophy },
      { name: "Changelog", href: "/admin/changelog", icon: FileText },
      { name: "Roadmap", href: "/admin/roadmap", icon: Map },
    ],
  },
  { label: "Insights", items: [{ name: "Analytics", href: "/admin/analytics", icon: BarChart3 }] },
];

export function isAdminLinkActive(pathname, href) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
}

export function currentAdminPage(pathname) {
  for (const group of ADMIN_NAV) {
    for (const item of group.items) {
      if (isAdminLinkActive(pathname, item.href)) return { ...item, group: group.label };
    }
  }
  return null;
}

export const adminButton = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-fg/10 bg-surface px-3 text-sm font-medium text-fg transition-colors hover:bg-fg/5 disabled:cursor-not-allowed disabled:opacity-50";
export const adminPrimaryButton = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50";

export function AdminPageHeader({ icon: Icon, title, description, actions, children }) {
  return (
    <header className="mb-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/10 text-ink-brand">
              <Icon size={22} aria-hidden="true" />
            </span>
          )}
          <h1 className="min-w-0 font-display text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">{title}</h1>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {description && <p className="mt-3 max-w-3xl text-sm leading-6 text-fg-subtle">{description}</p>}
      {children}
    </header>
  );
}

export function ResultsTabs() {
  const pathname = usePathname();
  const results = ADMIN_NAV.find((group) => group.label === "Results").items;
  return (
    <nav aria-label="Result types" className="mb-5">
      <ul className="grid grid-cols-2 gap-1 rounded-xl border border-fg/10 bg-fg/[0.03] p-1 sm:inline-flex">
        {results.map((item) => {
          const active = isAdminLinkActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors ${active ? "bg-surface text-fg shadow-card" : "text-fg-subtle hover:text-fg"}`}
              >
                <Icon size={16} aria-hidden="true" />
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function StatCard({ label, value, hint, href, tone = "brand", icon: Icon }) {
  const tones = {
    brand: "bg-brand-500/10 text-ink-brand",
    success: "bg-emerald-500/10 text-ink-success",
    info: "bg-sky-500/10 text-ink-info",
    warning: "bg-amber-500/10 text-ink-warning",
  };
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-fg-subtle sm:text-sm">{label}</p>
        {Icon && <span className={`hidden h-9 w-9 shrink-0 place-items-center rounded-lg sm:grid ${tones[tone]}`}><Icon size={18} aria-hidden="true" /></span>}
      </div>
      <p className="mt-2 font-display text-2xl font-extrabold text-fg sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-fg-subtle">{hint}</p>}
    </>
  );
  const className = "block rounded-2xl border border-fg/10 bg-surface p-4 shadow-card sm:p-5";
  return href
    ? <Link href={href} className={`${className} transition-colors hover:border-brand-400/40`}>{body}</Link>
    : <div className={className}>{body}</div>;
}
