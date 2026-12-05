"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { m } from "framer-motion";
import { PRIMARY_LINKS, isLinkActive } from "@/components/shared/Navbar";

const HIDDEN_PREFIXES = ["/admin", "/login", "/signup", "/forgot-password", "/complete-profile"];

export default function MobileTabBar() {
  const pathname = usePathname() || "/";
  if (pathname === "/" || HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return null;

  return (
    <nav aria-label="Quick navigation" className="ielts-site-navbar mobile-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-fg/10 bg-canvas/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {PRIMARY_LINKS.map((link) => {
          const active = isLinkActive(pathname, link);
          const Icon = link.icon;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={clsx("relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors", active ? "text-ink-brand" : "text-fg-subtle hover:text-fg")}
              >
                {active && <m.span layoutId="tab-dot" className="absolute top-0 h-0.5 w-8 rounded-full bg-brand-500" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                <Icon size={20} aria-hidden="true" strokeWidth={active ? 2.4 : 2} />
                <span className="max-w-full truncate px-1">{link.label === "Mock tests" ? "Mocks" : link.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
