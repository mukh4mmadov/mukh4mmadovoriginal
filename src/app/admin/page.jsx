'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, AlertTriangle, ArrowRight, Bot, CheckCircle2, LayoutDashboard, RefreshCw, Trophy, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import ActivityFeed from '@/components/admin/ActivityFeed';
import SystemHealth from '@/components/admin/SystemHealth';
import { AdminPageHeader, StatCard, adminButton } from '@/components/admin/AdminUI';
import { formatAggregateTime } from '@/lib/reading/metrics.mjs';

const count = (table, build = (query) => query) => build(supabase.from(table).select('*', { count: 'exact', head: true }));

const SECTIONS = [
  { id: 'passages', label: 'Reading passages finished', href: '/admin/analytics', test: true, all: () => count('reading_history'), week: (since) => count('reading_history', (q) => q.gte('completed_at', since)) },
  { id: 'readingMocks', label: 'Reading mocks', href: '/admin/readingmock-results', test: true, all: () => count('reading_mock_attempts'), week: (since) => count('reading_mock_attempts', (q) => q.gte('completed_at', since)) },
  { id: 'listening', label: 'Listening tests', href: '/admin/listening-results', test: true, all: () => count('listening_attempts'), week: (since) => count('listening_attempts', (q) => q.gte('completed_at', since)) },
  { id: 'writing', label: 'Writing feedback', href: '/admin/writing', test: true, all: () => count('writing_submissions'), week: (since) => count('writing_submissions', (q) => q.gte('created_at', since)) },
  { id: 'fullMocks', label: 'Full mocks', href: '/admin/full-mocks', test: true, all: () => count('full_mock_results'), week: (since) => count('full_mock_results', (q) => q.gte('completed_at', since)) },
  { id: 'coach', label: 'AI coach messages', href: '/admin/analytics', all: () => count('analytics_events', (q) => q.eq('event_type', 'ai_message_sent')), week: (since) => count('analytics_events', (q) => q.eq('event_type', 'ai_message_sent').gte('created_at', since)) },
  { id: 'words', label: 'Saved words', href: '/admin/users', all: () => count('vocabulary_items', (q) => q.is('removed_at', null)) },
  { id: 'review', label: 'Mistakes in review queues', href: '/admin/users', all: () => count('review_queue_items', (q) => q.is('removed_at', null)) },
  { id: 'push', label: 'Devices with reminders on', href: '/admin/announcements', all: () => count('push_subscriptions') },
];

const valueOf = (result) => (result && !result.error ? result.count ?? 0 : null);
const fmt = (value) => (value == null ? '—' : value.toLocaleString());

async function loadDashboard() {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const [rpc, learners, newLearners, openTickets, ...sections] = await Promise.all([
    supabase.rpc('get_admin_reading_metrics', { p_days: 30 }),
    count('profiles', (q) => q.eq('is_guest', false)),
    count('profiles', (q) => q.eq('is_guest', false).gte('created_at', since)),
    count('support_tickets', (q) => q.neq('status', 'resolved')),
    ...SECTIONS.map(async (section) => {
      const [all, week] = await Promise.all([section.all(), section.week ? section.week(since) : null]);
      return { all: valueOf(all), week: week ? valueOf(week) : null };
    }),
  ]);
  const metrics = Array.isArray(rpc.data) ? rpc.data[0] : rpc.data;
  return {
    metrics: rpc.error ? null : metrics || null,
    learners: valueOf(learners),
    newLearners: valueOf(newLearners),
    openTickets: valueOf(openTickets),
    sections: Object.fromEntries(SECTIONS.map((section, index) => [section.id, sections[index]])),
  };
}

function Attention({ data }) {
  const items = [];
  if (data.openTickets > 0) {
    items.push({ key: 'tickets', text: `${data.openTickets} open support ${data.openTickets === 1 ? 'ticket' : 'tickets'}`, href: '/admin/support', action: 'Open inbox' });
  }
  if (!data.metrics) {
    items.push({ key: 'metrics', text: 'Reading metrics could not be loaded. Check that the latest database migrations are applied.' });
  }
  if (!items.length) {
    return (
      <p className="mb-6 flex items-center gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm font-medium text-ink-success">
        <CheckCircle2 size={18} aria-hidden="true" /> Nothing needs your attention right now.
      </p>
    );
  }
  return (
    <section aria-label="Needs your attention" className="mb-6 space-y-2">
      {items.map((item) => (
        <div key={item.key} className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-ink-warning">
          <AlertTriangle size={18} aria-hidden="true" className="shrink-0" />
          <p className="min-w-0 flex-1 font-medium">{item.text}</p>
          {item.href && <Link href={item.href} className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">{item.action} <ArrowRight size={15} aria-hidden="true" /></Link>}
        </div>
      ))}
    </section>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!supabase) { setError('Supabase is not configured.'); setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      setData(await loadDashboard());
    } catch (loadError) {
      console.error('Error loading dashboard:', loadError);
      setError('Dashboard numbers could not be loaded. Check your connection and refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const sections = data?.sections || {};
  const testsThisWeek = SECTIONS.filter((section) => section.test).reduce((sum, section) => sum + (sections[section.id]?.week || 0), 0);
  const metrics = data?.metrics;
  const placeholder = loading && !data ? '…' : '—';
  const show = (value) => (loading && !data ? '…' : fmt(value));

  return (
    <div>
      <AdminPageHeader
        icon={LayoutDashboard}
        title="Dashboard"
        description="What learners are doing on the site. Results count signed-in learners only; guest results stay in their own browser. Dates use Asia/Tashkent."
        actions={<button type="button" onClick={() => void refresh()} disabled={loading} className={adminButton}><RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />Refresh</button>}
      />

      {error && <p role="alert" className="mb-6 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-ink-danger">{error}</p>}
      {data && <Attention data={data} />}

      <section aria-label="Key numbers" className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={Users} label="Registered learners" value={show(data?.learners)} hint={data?.newLearners != null ? `+${fmt(data.newLearners)} in the last 7 days` : null} href="/admin/users" />
        <StatCard icon={Activity} tone="success" label="Active learners today" value={metrics ? fmt(metrics.active_learners_today) : placeholder} hint="Finished at least one passage today" />
        <StatCard icon={Trophy} tone="info" label="Tests finished (7 days)" value={data ? fmt(testsThisWeek) : placeholder} hint="Passages, mocks, listening and writing" />
        <StatCard icon={Bot} tone="warning" label="AI coach messages (7 days)" value={show(sections.coach?.week)} href="/admin/analytics" />
      </section>

      <div className="mb-8 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="sections-title" className="rounded-2xl border border-fg/10 bg-surface p-5 shadow-card">
          <h2 id="sections-title" className="mb-3 text-lg font-bold text-fg">Activity by section</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-fg/10 text-left text-xs uppercase tracking-wide text-fg-subtle">
                  <th scope="col" className="py-2 pr-3 font-semibold">Section</th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold sm:px-3">7 days</th>
                  <th scope="col" className="py-2 pl-2 text-right font-semibold sm:pl-3">All time</th>
                </tr>
              </thead>
              <tbody>
                {SECTIONS.map((section) => {
                  const value = sections[section.id];
                  return (
                    <tr key={section.id} className="border-b border-fg/5 last:border-0">
                      <th scope="row" className="py-2.5 pr-3 text-left font-medium">
                        <Link href={section.href} className="text-fg underline-offset-2 hover:text-ink-brand hover:underline">{section.label}</Link>
                      </th>
                      <td className="whitespace-nowrap px-2 py-2.5 text-right tabular-nums text-fg-muted sm:px-3">{section.week ? (value?.week ? `+${fmt(value.week)}` : show(value?.week)) : <span className="text-fg-faint">n/a</span>}</td>
                      <td className="whitespace-nowrap py-2.5 pl-2 text-right font-semibold tabular-nums text-fg sm:pl-3">{show(value?.all)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="reading-title" className="rounded-2xl border border-fg/10 bg-surface p-5 shadow-card">
          <h2 id="reading-title" className="mb-3 text-lg font-bold text-fg">Reading at a glance</h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ['Average accuracy', metrics?.accuracy_percent != null ? `${metrics.accuracy_percent}%` : placeholder],
              ['Time per passage', metrics?.avg_seconds_per_attempt != null ? formatAggregateTime(metrics.avg_seconds_per_attempt) : placeholder],
              ['Questions answered', metrics ? fmt(metrics.answered) : placeholder],
              ['Guest profiles', metrics ? fmt(metrics.guest_profiles) : placeholder],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-fg/[0.04] p-3">
                <dt className="text-xs text-fg-subtle">{label}</dt>
                <dd className="mt-1 text-xl font-bold text-fg">{value}</dd>
              </div>
            ))}
          </dl>
          <Link href="/admin/analytics" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-brand underline-offset-2 hover:underline">Open analytics <ArrowRight size={15} aria-hidden="true" /></Link>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2"><ActivityFeed /><SystemHealth /></div>
    </div>
  );
}
