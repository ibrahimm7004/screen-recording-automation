"use client";

import RvuGate from "@/components/rvu/RvuGate";
import { toastError } from "@/components/rvu/toast";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { getRvuApiBase } from "@/components/rvu/rvuApi";
import { openEmrPatientChartUrl } from "@/components/rvu/openemrChartUrl";

type AuditRow = {
  id: number;
  action: string;
  actor: string;
  created_at: string;
  queue_id?: number | null;
  patient_id: number;
  patient_name: string;
  patient_label: string;
  suggested_cpt: string;
  confidence: string;
  reason: string;
  status_from: string;
  status_to: string;
  status_change: string;
  source: string;
};

export default function AuditLogPage() {
  const [query, setQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<"All" | "approve" | "dismiss" | "review">("All");
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retentionYears, setRetentionYears] = useState(7);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const res = await fetch(`${getRvuApiBase()}/api/rvu/audit-log?limit=200`);
        const json = (await res.json()) as {
          ok?: boolean;
          rows?: AuditRow[];
          meta?: { retention_years?: number };
          detail?: string;
        };
        if (!res.ok || !json.ok) throw new Error(json.detail || "Failed to load audit log");
        setRows(json.rows || []);
        if (json.meta?.retention_years) setRetentionYears(json.meta.retention_years);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load audit log";
        setLoadError(msg);
        toastError(msg);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (actionFilter !== "All" && r.action !== actionFilter) return false;
      if (!q) return true;
      return (
        r.suggested_cpt.toLowerCase().includes(q) ||
        r.patient_label.toLowerCase().includes(q) ||
        r.actor.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q)
      );
    });
  }, [rows, query, actionFilter]);

  const kpis = useMemo(() => {
    const approved = rows.filter((r) => r.action === "approve").length;
    const dismissed = rows.filter((r) => r.action === "dismiss").length;
    const reviewed = rows.filter((r) => r.action === "review").length;
    return { total: rows.length, approved, dismissed, reviewed };
  }, [rows]);

  return (
    <RvuGate>
      {() => (
        <div className="space-y-5">
          <section className="rounded-3xl border border-violet-300/30 bg-gradient-to-r from-violet-500/10 via-indigo-500/10 to-transparent p-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Audit Trail</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Every approve, dismiss, and review is logged with the <strong>suggested CPT code</strong>. Retention policy:{" "}
              <strong>{retentionYears} years</strong>. Export or archive for long-term storage as needed.
            </p>
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <KpiCard label="Total events" value={`${kpis.total}`} tone="brand" />
            <KpiCard label="Approved" value={`${kpis.approved}`} tone="emerald" />
            <KpiCard label="Dismissed" value={`${kpis.dismissed}`} tone="red" />
            <KpiCard label="Chart reviews" value={`${kpis.reviewed}`} tone="cyan" />
          </section>

          <div className="rounded-3xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="relative z-10 flex flex-col gap-3 border-b border-gray-200 bg-gray-50/60 px-4 py-4 dark:border-gray-800 dark:bg-gray-900/30 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Coding decisions log</p>
                <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                  Use <strong>Suggested CPT</strong> to confirm which code was approved or dismissed.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">⌕</span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search CPT / patient..."
                    className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm shadow-theme-xs focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90 sm:w-[200px]"
                  />
                </div>
                <select
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value as typeof actionFilter)}
                  className="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90"
                >
                  <option value="All">All actions</option>
                  <option value="approve">Approve</option>
                  <option value="dismiss">Dismiss</option>
                  <option value="review">Review</option>
                </select>
              </div>
            </div>

            {loading ? (
              <p className="px-4 py-8 text-sm text-gray-500">Loading audit log…</p>
            ) : loadError ? (
              <p className="px-4 py-8 text-sm text-red-600">{loadError}</p>
            ) : (
              <div className="max-h-[560px] overflow-auto rounded-b-3xl">
                <table className="w-full min-w-[1000px] text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50/80 text-left text-xs uppercase tracking-wider text-gray-500 dark:border-gray-700 dark:bg-gray-900/40">
                      <th className="px-4 py-3">Time</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Suggested CPT</th>
                      <th className="px-4 py-3">Patient</th>
                      <th className="px-4 py-3">Status change</th>
                      <th className="px-4 py-3">Reason</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((r) => (
                      <tr
                        key={r.id}
                        className="border-b border-gray-100 transition-colors hover:bg-gray-50/70 dark:border-gray-800 dark:hover:bg-white/[0.02]"
                      >
                        <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 dark:text-gray-400">
                          {r.created_at ? new Date(r.created_at).toLocaleString() : "—"}
                        </td>
                        <td className="px-4 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${actionBadge(r.action)}`}>
                            {r.action}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className="text-base font-bold text-brand-600 dark:text-brand-300">
                            {r.suggested_cpt || "—"}
                          </span>
                          {r.confidence ? (
                            <p className="mt-0.5 text-[10px] uppercase text-gray-500">{r.confidence}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-4">
                          {r.patient_id > 0 ? (
                            <Link
                              href={openEmrPatientChartUrl(r.patient_id)}
                              target="_blank"
                              className="font-medium text-gray-900 hover:underline dark:text-white"
                            >
                              {r.patient_label}
                            </Link>
                          ) : (
                            <span className="text-gray-600">{r.patient_label || "—"}</span>
                          )}
                          {r.queue_id ? (
                            <p className="mt-0.5 text-[10px] text-gray-500">Queue #{r.queue_id}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700 dark:text-gray-300">
                          {r.status_change || "—"}
                        </td>
                        <td className="px-4 py-4 max-w-[220px]">
                          <p className="line-clamp-2 text-xs text-gray-600 dark:text-gray-400">{r.reason || "—"}</p>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-gray-700 dark:text-gray-300">{r.actor || "—"}</td>
                        <td className="px-4 py-4 text-xs text-gray-500">{r.source || "—"}</td>
                      </tr>
                    ))}
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-12 text-center text-sm text-gray-500">
                          No audit entries match your filter. Approve or dismiss a row in Coding Queue first.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-gray-200 bg-gray-50/60 px-4 py-3 text-xs text-gray-600 dark:border-gray-800 dark:bg-gray-900/30 dark:text-gray-400">
              How to verify: match <strong>Suggested CPT</strong> here with the code shown in Coding Queue before you approved.
              Compare <strong>Reason</strong> with the suggestion text in the queue.
            </div>
          </div>
        </div>
      )}
    </RvuGate>
  );
}

function KpiCard({ label, value, tone }: { label: string; value: string; tone: "brand" | "emerald" | "red" | "cyan" }) {
  const toneClass =
    tone === "emerald"
      ? "border-emerald-200/30 from-emerald-500/10"
      : tone === "red"
      ? "border-red-200/30 from-red-500/10"
      : tone === "cyan"
      ? "border-cyan-200/30 from-cyan-500/10"
      : "border-brand-200/30 from-brand-500/10";
  return (
    <article className={`rounded-3xl border bg-gradient-to-br ${toneClass} to-transparent p-5 shadow-theme-sm dark:border-gray-800`}>
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{value}</p>
    </article>
  );
}

function actionBadge(action: string) {
  if (action === "approve") return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
  if (action === "dismiss") return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";
  return "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300";
}

