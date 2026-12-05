"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, ClipboardList, Download, RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { exportQuery } from "@/lib/admin/export";
import { getMockBand } from "@/lib/reading/mock-scoring.mjs";
import { AdminPageError, AdminPageLoading } from "@/components/admin/AdminPageStatus";
import { AdminPageHeader, ResultsTabs } from "@/components/admin/AdminUI";

const PAGE_SIZE = 25;
const pageButtonClass = "min-h-10 rounded-lg border border-fg/10 px-4 text-sm font-medium text-fg transition hover:bg-fg/5 disabled:cursor-not-allowed disabled:opacity-40";

export default function AdminReadingMockResultsPage() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const from = page * PAGE_SIZE;
      const { data, count, error: queryError } = await supabase
        .from("reading_mock_attempts")
        .select("attempt_key, result_data, completed_at, user:profiles!reading_mock_attempts_user_id_fkey(id, full_name, username, email)", { count: "exact" })
        .order("completed_at", { ascending: false })
        .range(from, from + PAGE_SIZE - 1);
      if (queryError) throw queryError;
      setRows(data || []);
      setTotal(count || 0);
    } catch (loadError) {
      console.error("Could not load admin reading mock results:", loadError);
      setError("Reading mock results could not be loaded. Confirm that migration 012_admin_reading_mock_attempts.sql has been applied, then retry.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { void loadResults(); }, [loadResults]);

  const header = (
    <>
      <AdminPageHeader icon={ClipboardList} title="Reading mock results" description="All saved reading mock attempts from signed-in learners, newest first. Guest results are stored only in their browser unless they sign in and sync them." />
      <ResultsTabs />
    </>
  );
  if (loading && rows.length === 0) return <div>{header}<AdminPageLoading label="Loading reading mock results" /></div>;
  if (error && rows.length === 0) return <div>{header}<AdminPageError message={error} onRetry={() => void loadResults()} /></div>;

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <div>
      {header}
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-ink-danger">{error}</p>}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-fg-muted">{total.toLocaleString()} {total === 1 ? "attempt" : "attempts"}</p>
        <button type="button" onClick={() => void loadResults()} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-fg/10 px-3 text-sm text-fg hover:bg-fg/5"><RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden="true" />Refresh</button>
        <button type="button" onClick={() => exportQuery("reading-mock-results", supabase.from("reading_mock_attempts").select("result_data, completed_at, user:profiles!reading_mock_attempts_user_id_fkey(full_name, email)").order("completed_at", { ascending: false }), [{ label: "Learner", value: (r) => r.user?.full_name }, { label: "Email", value: (r) => r.user?.email }, { label: "Score", value: (r) => r.result_data?.rawScore }, { label: "Band", value: (r) => getMockBand(Number(r.result_data?.rawScore)) }, { label: "Time (s)", value: (r) => r.result_data?.elapsedSeconds }, { label: "Finished", value: (r) => r.completed_at }]).catch((e) => window.alert(e.message))} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-fg/10 px-3 text-sm text-fg hover:bg-fg/5"><Download size={15} aria-hidden="true" />Export CSV</button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-fg/10 bg-fg/[0.03]">
        <table className="w-full min-w-[760px]">
          <thead><tr className="border-b border-fg/10 text-left text-xs uppercase tracking-wide text-fg-subtle">
            <th className="p-4">Learner</th><th className="p-4">Completed</th><th className="p-4 text-center">Score</th><th className="p-4 text-center">Est. band</th><th className="p-4 text-center">Time</th><th className="p-4 text-right">Review</th>
          </tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={6} className="p-6 text-left text-fg-subtle sm:p-10 sm:text-center">No saved reading mock results yet.</td></tr> : rows.map((row) => {
              const result = row.result_data || {};
              const learner = row.user || {};
              const expanded = selectedId === row.attempt_key;
              const elapsed = Number(result.elapsedSeconds) || 0;
              return <Fragment key={row.attempt_key}>
                <tr key={row.attempt_key} className="border-b border-fg/10 text-sm text-fg hover:bg-fg/[0.03]">
                  <td className="p-4"><p className="font-medium text-fg">{learner.full_name || learner.username || "Unknown learner"}</p><p className="mt-1 text-xs text-fg-subtle">{learner.email || learner.id || "No account details"}</p></td>
                  <td className="p-4 text-fg-muted">{row.completed_at ? new Date(row.completed_at).toLocaleString() : "—"}</td>
                  <td className="p-4 text-center font-semibold">{Number(result.rawScore) || 0}/{Number(result.total) || 40}</td>
                  <td className="p-4 text-center">{getMockBand(Number(result.rawScore)) != null ? Number(getMockBand(Number(result.rawScore))).toFixed(1) : "—"}</td>
                  <td className="p-4 text-center">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}</td>
                  <td className="p-4 text-right"><button type="button" aria-expanded={expanded} onClick={() => setSelectedId(expanded ? null : row.attempt_key)} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-fg/10 px-3 text-sm hover:bg-fg/5">{expanded ? "Hide" : "View"}{expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</button></td>
                </tr>
                {expanded && <tr key={`${row.attempt_key}-details`} className="border-b border-fg/10"><td colSpan={6} className="p-4 sm:p-6">
                  <div className="mb-5 grid gap-3 sm:grid-cols-3">{(Array.isArray(result.sections) ? result.sections : []).map((section) => <section key={`${row.attempt_key}-${section.title}`} className="rounded-lg border border-fg/10 p-3"><p className="text-xs uppercase text-fg-subtle">{section.difficulty} · {section.answered}/{section.total} answered</p><h3 className="mt-1 font-semibold text-fg">{section.title}</h3><p className="mt-2 text-lg font-bold text-fg">{section.correct}/{section.total}</p></section>)}</div>
                  <h2 className="mb-3 font-semibold text-fg">Answer review</h2>
                  <div className="space-y-2">{(Array.isArray(result.answers) ? result.answers : []).map((answer) => <article key={`${row.attempt_key}-q${answer.number}`} className="rounded-lg bg-fg/[0.03] p-3 text-sm"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium text-fg">Q{answer.number} · Passage {answer.passageNumber}: {answer.prompt}</p>{(() => { const skipped = !answer.userAnswer || answer.userAnswer === "Skipped"; return <span className={answer.correct ? "text-ink-success" : skipped ? "text-ink-warning" : "text-ink-danger"}>{answer.correct ? "Correct" : skipped ? "Skipped" : "Incorrect"}</span>; })()}</div><p className="mt-2 text-fg-muted">Learner: {!answer.userAnswer || answer.userAnswer === "Skipped" ? "Not answered" : answer.userAnswer} · Correct: {answer.correctAnswer || "—"}</p>{answer.explanation && <p className="mt-1 text-fg-subtle">{answer.explanation}</p>}</article>)}</div>
                  {result.autoSubmitReason && <p className="mt-4 text-sm text-ink-warning">Auto-submitted: {result.autoSubmitReason}</p>}
                </td></tr>}
              </Fragment>;
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm text-fg-muted"><span>Page {page + 1} of {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page === 0 || loading} onClick={() => setPage((current) => current - 1)} className={pageButtonClass}>Previous</button><button type="button" disabled={page + 1 >= pageCount || loading} onClick={() => setPage((current) => current + 1)} className={pageButtonClass}>Next</button></div></div>
    </div>
  );
}
