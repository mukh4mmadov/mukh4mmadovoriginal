"use client";

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ExternalLink, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { isAdmin } from '@/lib/supabase/auth-admin';
import AdminNotifications, { useTicketsNeedingReply } from './AdminNotifications';
import { ADMIN_NAV, currentAdminPage, isAdminLinkActive } from './AdminUI';
import { useTheme } from '@/components/theme/ThemeProvider';
import { AdminPageError } from './AdminPageStatus';

export default function AdminLayout({ children }) {
  const { user, signOut, isLoading: authLoading } = useAuth();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  useEffect(() => { pathnameRef.current = pathname; });
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState(null);
  const [adminCheckError, setAdminCheckError] = useState('');
  const [adminCheckAttempt, setAdminCheckAttempt] = useState(0);
  const [isOffline, setIsOffline] = useState(false);
  const { resolved, toggle: toggleTheme } = useTheme();
  const darkMode = resolved === 'dark';
  const ticketsNeedingReply = useTicketsNeedingReply(isAdminUser === true);

  useEffect(() => {
    document.body.classList.add('admin-active');
    return () => document.body.classList.remove('admin-active');
  }, []);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isSidebarOpen) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isSidebarOpen]);

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      setAdminCheckError('');
      setIsAdminUser(null);
      setAdminCheckAttempt((attempt) => attempt + 1);
    };

    setIsOffline(!navigator.onLine);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    async function checkAdmin() {
      if (authLoading) return;

      if (!user || user.is_anonymous) {
        setIsAdminUser(false);
        router.replace(`/login?next=${encodeURIComponent(pathnameRef.current || '/admin')}`);
        return;
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setAdminCheckError('You are offline. Reconnect to verify admin access and load admin data.');
        return;
      }

      setIsAdminUser(null);
      setAdminCheckError('');
      try {
        const admin = await isAdmin(user.id);
        if (!isActive) return;
        setIsAdminUser(admin);
        if (!admin) {
          router.replace('/?noAdminAccess=1');
        }
      } catch (error) {
        console.error('Error checking admin status:', error);
        if (!isActive) return;
        setAdminCheckError(
          typeof navigator !== 'undefined' && !navigator.onLine
            ? 'You are offline. Reconnect and retry to verify admin access.'
            : 'Admin access could not be verified. Please retry.',
        );
      }
    }

    checkAdmin();

    return () => {
      isActive = false;
    };
  }, [authLoading, user, router, adminCheckAttempt]);

  if (isOffline) {
    return (
      <div className="min-h-screen bg-surface p-4 pt-16">
        <div className="mx-auto max-w-xl rounded-xl border border-amber-300/30 bg-amber-300/10 p-6 text-center text-ink-warning">
          <h1 className="text-lg font-semibold">Admin is unavailable offline</h1>
          <p className="mt-2 text-sm">Reconnect to verify administrator access and load current admin data.</p>
          <button
            type="button"
            onClick={() => {
              setIsOffline(!navigator.onLine);
              if (navigator.onLine) {
                setAdminCheckError('');
                setIsAdminUser(null);
                setAdminCheckAttempt((attempt) => attempt + 1);
              }
            }}
            className="mt-4 min-h-11 rounded-lg border border-amber-200/30 px-4 text-sm font-semibold hover:bg-amber-200/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          >
            Retry connection
          </button>
        </div>
      </div>
    );
  }

  if (adminCheckError) {
    return (
      <div className="min-h-screen bg-surface p-4 pt-16">
        <div className="mx-auto max-w-xl">
          <AdminPageError
            message={adminCheckError}
            onRetry={() => setAdminCheckAttempt((attempt) => attempt + 1)}
          />
        </div>
      </div>
    );
  }

  if (authLoading || isAdminUser === null) {
    return (
      <div className="min-h-screen flex items-center justify-center" role="status" aria-label="Checking admin access">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500" aria-hidden="true" />
      </div>
    );
  }

  if (!isAdminUser) {
    return null;
  }

  const page = currentAdminPage(pathname);
  const badges = { support: ticketsNeedingReply.length };

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-canvas">
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setIsSidebarOpen(false)} aria-hidden="true" />
      )}

      <aside
        id="admin-navigation"
        className={`fixed left-0 top-0 z-50 h-full w-64 border-r border-fg/10 bg-surface transition-transform duration-300 lg:visible lg:z-40 lg:translate-x-0 ${
          isSidebarOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-fg/10 px-4 py-3">
            <Link href="/admin" className="flex items-center gap-2 font-display text-lg font-extrabold text-fg">
              <img src="/favicon.svg" alt="" width={28} height={28} className="h-7 w-7" />
              Admin
            </Link>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-fg-subtle hover:bg-fg/5 hover:text-fg lg:hidden"
              aria-label="Close admin navigation"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Admin navigation" className="flex-1 space-y-5 overflow-y-auto p-3">
            {ADMIN_NAV.map((group, index) => (
              <div key={group.label || index}>
                {group.label && <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-fg-faint">{group.label}</p>}
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isAdminLinkActive(pathname, item.href);
                    const badge = item.badge ? badges[item.badge] : 0;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                            active ? 'bg-brand-500/10 text-ink-brand' : 'text-fg-subtle hover:bg-fg/5 hover:text-fg'
                          }`}
                        >
                          <Icon size={18} aria-hidden="true" />
                          <span className="flex-1">{item.name}</span>
                          {badge > 0 && (
                            <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                              {badge}<span className="sr-only"> {badge === 1 ? 'ticket needs' : 'tickets need'} a reply</span>
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="space-y-0.5 border-t border-fg/10 p-3">
            <p className="truncate px-3 pb-1 text-xs text-fg-faint" title={user?.email}>{user?.email}</p>
            <Link href="/home" className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-fg-subtle transition-colors hover:bg-fg/5 hover:text-fg">
              <ExternalLink size={18} aria-hidden="true" />
              View site
            </Link>
            <button type="button" onClick={handleSignOut} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-fg-subtle transition-colors hover:bg-fg/5 hover:text-fg">
              <LogOut size={18} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 lg:ml-64">
        <header className="sticky top-0 z-30 border-b border-fg/10 bg-surface/85 backdrop-blur-xl">
          <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
            <button
              type="button"
              onClick={() => setIsSidebarOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-fg-subtle hover:bg-fg/5 hover:text-fg lg:hidden"
              aria-label={isSidebarOpen ? 'Close admin navigation' : 'Open admin navigation'}
              aria-expanded={isSidebarOpen}
              aria-controls="admin-navigation"
            >
              {isSidebarOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
            <p className="min-w-0 flex-1 truncate text-sm text-fg-subtle">
              {page?.group && <span className="hidden sm:inline">{page.group} / </span>}
              <span className="font-semibold text-fg">{page?.name || 'Admin'}</span>
            </p>
            <AdminNotifications tickets={ticketsNeedingReply} />
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-fg-subtle hover:bg-fg/5 hover:text-fg"
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {darkMode ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
