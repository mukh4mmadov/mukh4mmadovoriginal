'use client';

import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Clock, Award, MessageSquare, Calendar } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { AdminPageLoading } from '@/components/admin/AdminPageStatus';
import { formatAggregateTime } from '@/lib/reading/metrics.mjs';
import { AdminPageHeader } from '@/components/admin/AdminUI';
import { mapAdminReadingMetrics } from '@/lib/reading/admin-analytics.mjs';

export default function AdminAnalytics() {
  const [data, setData] = useState({ attempts: [], readingTime: [], aiUsage: [], registrations: [], questionTypes: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [metricsUnavailable, setMetricsUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadAnalytics() {
      try {
        const metricsResult = await supabase?.rpc('get_admin_reading_metrics', { p_days: 30 }) || { data: null, error: true };
        if (!active) return;
        const metrics = Array.isArray(metricsResult.data) ? metricsResult.data[0] : metricsResult.data;
        if (metricsResult.error || !metrics) {
          setMetricsUnavailable(true);
          setData({ attempts: [], readingTime: [], aiUsage: [], registrations: [], questionTypes: [] });
          return;
        }
        setData(mapAdminReadingMetrics(metrics));
      } catch (error) {
        console.error('Error loading analytics:', error);
        if (active) setMetricsUnavailable(true);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    loadAnalytics();
    return () => { active = false; };
  }, []);

  if (isLoading) return <AdminPageLoading label="Loading analytics" />;

  const typeLabel = (type) => String(type || 'unknown type').replace(/-/g, ' ');

  return (
    <div>
      <AdminPageHeader icon={BarChart3} title="Analytics" description="The last 30 days, one bar per day (Asia/Tashkent). Hover or tap a bar for its value; open “Daily numbers” under a chart for the full list. AI messages come from analytics events." />
      {metricsUnavailable && <p role="status" className="mb-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-ink-warning">Reading metrics unavailable. Check the database migration and try again.</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartPanel icon={TrendingUp} title="Passages finished" data={data.attempts} color="bg-brand-500" />
        <ChartPanel icon={Clock} title="Reading time" data={data.readingTime} color="bg-emerald-500" time />
        <ChartPanel icon={MessageSquare} title="AI coach messages" data={data.aiUsage} color="bg-violet-500" />
        <ChartPanel icon={Calendar} title="New registrations" data={data.registrations} color="bg-sky-500" />
      </div>
      <section className="mt-6 rounded-2xl border border-fg/10 bg-surface p-5 shadow-card" aria-labelledby="question-types-title">
        <div className="mb-3 flex items-center gap-2"><Award className="text-ink-brand" size={20} aria-hidden="true" /><h2 id="question-types-title" className="text-lg font-bold text-fg">Question types</h2></div>
        {data.questionTypes.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-fg/10 text-left text-xs uppercase tracking-wide text-fg-subtle">
                  <th scope="col" className="py-2 pr-3 font-semibold">Type</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Answered</th>
                  <th scope="col" className="py-2 pl-3 font-semibold">Accuracy</th>
                </tr>
              </thead>
              <tbody>
                {[...data.questionTypes].sort((a, b) => a.accuracy - b.accuracy).map((item) => (
                  <tr key={item.type} className="border-b border-fg/5 last:border-0">
                    <th scope="row" className="py-2.5 pr-3 text-left font-medium capitalize text-fg">{typeLabel(item.type)}</th>
                    <td className="px-3 py-2.5 text-right tabular-nums text-fg-muted">{item.count}</td>
                    <td className="py-2.5 pl-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-fg/10 sm:w-40"><div className={`h-full ${item.accuracy >= 70 ? 'bg-emerald-500' : item.accuracy >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${Math.min(100, item.accuracy)}%` }} /></div>
                        <span className="tabular-nums font-semibold text-fg">{item.accuracy}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-fg-subtle">Weakest types first: these are where learners need the most practice.</p>
          </div>
        ) : <p className="text-sm text-fg-faint">No answers saved in this period.</p>}
      </section>
    </div>
  );
}

const dayLabel = (date) => {
  const value = date ? new Date(`${date}T00:00:00Z`) : null;
  return value && !Number.isNaN(value.getTime()) ? value.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '';
};

function ChartPanel({ icon: Icon, title, data, color, time = false }) {
  const values = data.map((item) => item.count ?? item.value ?? 0);
  const total = values.reduce((sum, value) => sum + value, 0);
  const max = Math.max(...values, 0);
  const peakIndex = values.indexOf(max);
  const show = (value) => (time ? formatAggregateTime(value) : value.toLocaleString());
  return (
    <section className="rounded-2xl border border-fg/10 bg-surface p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2"><Icon className="text-ink-brand" size={20} aria-hidden="true" /><h2 className="text-lg font-bold text-fg">{title}</h2></div>
        <div className="text-right">
          <p className="font-display text-2xl font-extrabold text-fg">{show(total)}</p>
          <p className="text-xs text-fg-subtle">{max > 0 ? `30 days · peak ${show(max)} on ${dayLabel(data[peakIndex]?.date)}` : '30 days · no activity'}</p>
        </div>
      </div>
      {data.length ? (
        <>
          <div className="flex h-28 items-end gap-[2px]" role="img" aria-label={`${title}: ${show(total)} in total over ${data.length} days`}>
            {data.map((item, index) => (
              <div key={item.date || index} title={`${dayLabel(item.date)}: ${show(values[index])}`} className="flex h-full min-w-0 flex-1 items-end rounded-t bg-fg/[0.04]">
                <div className={`w-full rounded-t ${color}`} style={{ height: values[index] > 0 ? `${Math.max(6, (values[index] / (max || 1)) * 100)}%` : 0 }} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-fg-faint"><span>{dayLabel(data[0]?.date)}</span><span>{dayLabel(data[data.length - 1]?.date)}</span></div>
          <details className="mt-3">
            <summary className="cursor-pointer text-sm text-ink-brand">Daily numbers</summary>
            <ul className="mt-2 grid max-h-56 grid-cols-2 gap-x-4 overflow-y-auto text-xs sm:grid-cols-3">
              {data.map((item, index) => (
                <li key={item.date || index} className="flex justify-between border-b border-fg/5 py-1"><span className="text-fg-subtle">{dayLabel(item.date)}</span><span className="tabular-nums text-fg">{show(values[index])}</span></li>
              ))}
            </ul>
          </details>
        </>
      ) : <p className="text-sm text-fg-faint">No data for this period.</p>}
    </section>
  );
}
