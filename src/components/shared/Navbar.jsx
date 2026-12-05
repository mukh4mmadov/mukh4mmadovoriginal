"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  Headphones,
  House,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PenLine,
  Settings,
  Sun,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/components/theme/ThemeProvider";
import { requestHelpDialog } from "@/lib/help-dialog";

export const PRIMARY_LINKS = [
  { href: "/home", label: "Home", icon: House },
  { href: "/reading", label: "Reading", icon: BookOpen },
  { href: "/listening", label: "Listening", icon: Headphones },
  { href: "/writing", label: "Writing", icon: PenLine },
  { href: "/full-mock", label: "Mock tests", icon: ClipboardCheck, match: ["/full-mock", "/readingmock"] },
];

const ACCOUNT_LINKS = [
  { href: "/profile", label: "My profile", icon: User },
  { href: "/statistics", label: "Statistics", icon: BarChart3 },
  { href: "/my-feedback", label: "My feedback", icon: MessageSquare },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function isLinkActive(pathname, link) {
  const roots = link.match || [link.href];
  return roots.some((root) => pathname === root || pathname?.startsWith(`${root}/`));
}

function initialsOf(profile, user) {
  if (profile?.full_name) {
    return profile.full_name.split(" ").filter(Boolean).map((part) => part[0]).join("").toUpperCase().slice(0, 2);
  }
  return user?.email?.[0]?.toUpperCase() || "U";
}

function Avatar({ profile, user, size = 32 }) {
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold text-white ring-2 ring-surface"
      style={{ width: size, height: size }}
    >
      {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" /> : initialsOf(profile, user)}
    </span>
  );
}

function ThemeToggle({ className }) {
  const { resolved, toggle } = useTheme();
  const dark = resolved === "dark";
  const label = dark ? "Switch to light theme" : "Switch to dark theme";
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className={clsx("relative grid h-10 w-10 place-items-center overflow-hidden rounded-xl text-fg-muted transition hover:bg-fg/5 hover:text-fg", className)}>
      <AnimatePresence initial={false} mode="wait">
        <m.span
          key={dark ? "sun" : "moon"}
          initial={{ y: 14, opacity: 0, rotate: -40 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: -14, opacity: 0, rotate: 40 }}
          transition={{ duration: 0.2 }}
          className="grid place-items-center"
        >
          {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </m.span>
      </AnimatePresence>
    </button>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const { user, profile, signOut, isLoading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef(null);
  const accountButtonRef = useRef(null);
  const accountRef = useRef(null);
  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Learner";

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen && !accountOpen) return undefined;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      if (menuOpen) {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
      if (accountOpen) {
        setAccountOpen(false);
        accountButtonRef.current?.focus();
      }
    };
    const onPointer = (event) => {
      if (accountOpen && !accountRef.current?.contains(event.target)) setAccountOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [menuOpen, accountOpen]);

  const handleSignOut = async () => {
    setAccountOpen(false);
    setMenuOpen(false);
    await signOut();
  };

  const openHelp = (event) => {
    setAccountOpen(false);
    setMenuOpen(false);
    requestHelpDialog(event.currentTarget);
  };

  return (
    <header className="ielts-site-navbar sticky top-0 z-50">
      <div className={clsx("border-b transition-colors duration-300", scrolled || menuOpen ? "border-fg/10 bg-canvas/80 backdrop-blur-xl" : "border-transparent bg-canvas/0")}>
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
          <Link href={user ? "/home" : "/"} className="mr-1 flex min-w-0 items-center gap-2 rounded-xl sm:mr-2 sm:gap-2.5" aria-label="Mukh4mmadov IELTS home">
            <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
            <span className="truncate font-display text-[15px] font-extrabold tracking-tight text-fg sm:text-[17px]">
              Mukh4mmadov<span className="hidden text-ink-brand min-[400px]:inline"> IELTS</span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden flex-1 items-center gap-1 lg:flex">
            {PRIMARY_LINKS.map((link) => {
              const active = isLinkActive(pathname, link);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={clsx("relative rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors", active ? "text-fg" : "text-fg-subtle hover:text-fg")}
                >
                  {active && <m.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-xl bg-fg/[0.07]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
            <button type="button" onClick={openHelp} className="hidden h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-fg-subtle transition hover:bg-fg/5 hover:text-fg sm:inline-flex">
              <LifeBuoy size={17} aria-hidden="true" /> Help
            </button>
            <ThemeToggle />

            {isLoading ? (
              <span className="skeleton ml-1 h-8 w-8 !rounded-full" aria-hidden="true" />
            ) : user ? (
              <div ref={accountRef} className="relative ml-1 hidden lg:block">
                <button
                  ref={accountButtonRef}
                  type="button"
                  onClick={() => setAccountOpen((open) => !open)}
                  aria-expanded={accountOpen}
                  aria-controls="account-menu"
                  aria-label={`Account menu for ${displayName}`}
                  className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 transition hover:bg-fg/5"
                >
                  <Avatar profile={profile} user={user} />
                  <span className="max-w-[8rem] truncate text-sm font-semibold text-fg">{displayName}</span>
                  <ChevronDown size={15} aria-hidden="true" className={clsx("text-fg-subtle transition-transform", accountOpen && "rotate-180")} />
                </button>
                <AnimatePresence>
                  {accountOpen && (
                    <m.div
                      id="account-menu"
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-full mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-fg/10 bg-surface p-1.5 shadow-lift"
                    >
                      <div className="mb-1 border-b border-fg/10 px-3 pb-3 pt-2">
                        <p className="truncate text-sm font-semibold text-fg">{displayName}</p>
                        <p className="truncate text-xs text-fg-subtle">{user.email}</p>
                      </div>
                      {ACCOUNT_LINKS.map(({ href, label, icon: Icon }) => (
                        <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-fg-muted transition hover:bg-fg/5 hover:text-fg">
                          <Icon size={16} aria-hidden="true" /> {label}
                        </Link>
                      ))}
                      <button type="button" onClick={handleSignOut} className="mt-1 flex w-full items-center gap-3 rounded-xl border-t border-fg/10 px-3 py-2 text-left text-sm text-fg-muted transition hover:bg-fg/5 hover:text-fg">
                        <LogOut size={16} aria-hidden="true" /> Sign out
                      </button>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link href="/login" className="btn-primary ml-1 !min-h-10 whitespace-nowrap !px-3 !py-2 text-sm sm:!px-4">
                Sign in
              </Link>
            )}

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="grid h-10 w-10 place-items-center rounded-xl text-fg transition hover:bg-fg/5 lg:hidden"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
            >
              {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {menuOpen && (
            <m.div
              id="mobile-navigation"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-fg/10 lg:hidden"
            >
              <nav aria-label="Mobile navigation" className="mx-auto max-w-7xl space-y-1 px-4 py-4 sm:px-6">
                {PRIMARY_LINKS.map((link) => {
                  const active = isLinkActive(pathname, link);
                  const Icon = link.icon;
                  return (
                    <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={clsx("flex items-center gap-3 rounded-xl px-3 py-3 font-semibold transition", active ? "bg-brand-500/10 text-ink-brand" : "text-fg hover:bg-fg/5")}>
                      <Icon size={18} aria-hidden="true" /> {link.label}
                    </Link>
                  );
                })}
                <div className="my-2 border-t border-fg/10" />
                {user ? (
                  <>
                    <div className="flex items-center gap-3 px-3 py-2">
                      <Avatar profile={profile} user={user} size={36} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-fg">{displayName}</p>
                        <p className="truncate text-xs text-fg-subtle">{user.email}</p>
                      </div>
                    </div>
                    {ACCOUNT_LINKS.map(({ href, label, icon: Icon }) => (
                      <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-fg-muted transition hover:bg-fg/5 hover:text-fg">
                        <Icon size={18} aria-hidden="true" /> {label}
                      </Link>
                    ))}
                  </>
                ) : (
                  <Link href="/login" className="btn-primary w-full">Sign in</Link>
                )}
                <button type="button" onClick={openHelp} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-fg-muted transition hover:bg-fg/5 hover:text-fg">
                  <LifeBuoy size={18} aria-hidden="true" /> Help
                </button>
                {user && (
                  <button type="button" onClick={handleSignOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-fg-muted transition hover:bg-fg/5 hover:text-fg">
                    <LogOut size={18} aria-hidden="true" /> Sign out
                  </button>
                )}
              </nav>
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
