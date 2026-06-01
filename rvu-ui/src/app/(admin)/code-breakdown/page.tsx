"use client";

import RvuGate from "@/components/rvu/RvuGate";
import RvuCptBarChart from "@/components/rvu/charts/RvuCptBarChart";
import { fetchRvuJson } from "@/components/rvu/rvuApi";
import { resolveCptBreakdownRows, type CptBreakdownRow } from "@/components/rvu/rvuCptBreakdown";
import { getRvuSessionUser } from "@/components/rvu/rvuSession";
import { toastError } from "@/components/rvu/toast";
import { useEffect, useMemo, useState } from "react";

type ProxyRow = { cpt: string; description: string; proxy_wrvu: number; avg_fee_today: number };

export default function CodeBreakdownPage() {
  const [rows, setRows] = useState<CptBreakdownRow[]>(
    resolveCptBreakdownRows(undefined, [], {})
  );
  const [proxyRows, setProxyRows] = useState<ProxyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const { res, data: json } = await fetchRvuJson<{
          ok?: boolean;
          rows?: { cpt: string; count: number }[];
          cpt_breakdown?: CptBreakdownRow[];
          proxy_table?: ProxyRow[];
          cpt_eligible?: Record<string, number>;
          detail?: string;
        }>("/api/rvu/cpt-breakdown", getRvuSessionUser());
        if (!res.ok || !json.ok) {
          throw new Error(json.detail || `Failed to load CPT breakdown (${res.status})`);
        }
        const top = (json.rows || []).map((r) => ({
          cpt: String(r.cpt),
          count: Number((r as { count?: number }).count ?? (r as { cnt?: number }).cnt) || 0,
        }));
        setRows(resolveCptBreakdownRows(json.cpt_breakdown, top, json.cpt_eligible));
        setProxyRows(Array.isArray(json.proxy_table) ? json.proxy_table : []);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load CPT breakdown";
        setLoadError(msg);
        toastError(msg);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const stats = useMemo(() => {
    const totalCodes = rows.reduce((acc, r) => acc + r.count, 0);
    const gaps = rows.filter((r) => r.gap).length;
    const eligibleTotal = rows.reduce((acc, r) => acc + (r.eligible || 0), 0);
    const top = [...rows].sort((a, b) => b.count - a.count)[0];
    const topLabel = top ? `${top.cpt}` : "-";
    return { totalCodes, gaps, topLabel, eligibleTotal };
  }, [rows]);

  return (
    <RvuGate>
      {() => (
        <div className="space-y-5">
          <section className="rounded-3xl border border-cyan-300/30 bg-gradient-to-r from-cyan-500/10 via-brand-500/10 to-transparent p-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Code Breakdown</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              CPT distribution with quick visibility for missed billing opportunities.
            </p>
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <KpiCard label="Total CPT Events" value={`${stats.totalCodes}`} detail="Today" tone="cyan" />
            <KpiCard label="Eligible Gaps" value={`${stats.gaps}`} detail={`${stats.eligibleTotal} eligible patients (month)`} tone="red" />
            <KpiCard label="Top CPT" value={stats.topLabel} detail="Highest volume code" tone="brand" />
          </section>

          <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">CPT Volume Bar Chart</h3>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                  Counts of billed CPTs. Use this to detect sudden drops by code category.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
                <span className="font-semibold">Legend:</span> Cyan = billed today, Red = eligible patients not billed today
              </div>
            </div>
            <RvuCptBarChart data={rows.map((r) => ({ cpt: r.cpt, count: r.count, gap: r.gap }))} />
          </div>

          {loading ? (
            <div className="text-sm text-gray-600 dark:text-gray-400">Loading CPT counts…</div>
          ) : loadError ? (
            <div className="text-sm text-red-600 dark:text-red-300">{loadError}</div>
          ) : null}

          <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="border-b border-gray-200 bg-gray-50/60 px-4 py-4 dark:border-gray-800 dark:bg-gray-900/30">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Detailed Breakdown Table</p>
              <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                One row per CPT code with label + count. “Gap” highlights codes with zero count where eligible patients may exist.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80 dark:border-gray-700 dark:bg-gray-900/40">
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">CPT</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Description</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Count</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Flag</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.cpt}
                      className="border-b border-gray-100 transition-colors hover:bg-gray-50/70 dark:border-gray-800 dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">{r.cpt}</td>
                      <td className="px-4 py-4 text-sm text-gray-700 dark:text-gray-300">{r.label}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{r.count}</td>
                      <td className="px-4 py-4">
                        {r.gap ? (
                          <span className="inline-flex whitespace-nowrap rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-300">
                            Gap
                          </span>
                        ) : r.count === 0 ? (
                          <span className="inline-flex whitespace-nowrap rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                            —
                          </span>
                        ) : (
                          <span className="inline-flex whitespace-nowrap rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                            OK
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="border-b border-gray-200 bg-gray-50/60 px-4 py-4 dark:border-gray-800 dark:bg-gray-900/30">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Proxy wRVU catalog</p>
              <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                Proxy weights from the RVU spec; avg fee column is the mean billed fee for today where that CPT appears.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80 dark:border-gray-700 dark:bg-gray-900/40">
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">CPT Code</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Description</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Proxy wRVU</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Avg fee today</th>
                  </tr>
                </thead>
                <tbody>
                  {(proxyRows.length ? proxyRows : []).map((r) => (
                    <tr
                      key={r.cpt}
                      className="border-b border-gray-100 transition-colors hover:bg-gray-50/70 dark:border-gray-800 dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">{r.cpt}</td>
                      <td className="px-4 py-4 text-sm text-gray-700 dark:text-gray-300">{r.description}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-cyan-700 dark:text-cyan-300">
                        {Number(r.proxy_wrvu).toFixed(1)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                        {formatUsd(r.avg_fee_today)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </RvuGate>
  );
}

function formatUsd(v: number) {
  const n = Number.isFinite(v) ? v : 0;
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
  } catch {
    return `$${Math.round(n)}`;
  }
}

function KpiCard({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string;
  detail: string;
  tone: "brand" | "red" | "cyan";
}) {
  const toneClass =
    tone === "red"
      ? "border-red-200/30 from-red-500/10"
      : tone === "cyan"
      ? "border-cyan-200/30 from-cyan-500/10"
      : "border-brand-200/30 from-brand-500/10";

  return (
    <article className={`rounded-3xl border bg-gradient-to-br ${toneClass} to-transparent p-5 shadow-theme-sm dark:border-gray-800`}>
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{value}</p>
      <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">{detail}</p>
    </article>
  );
}

