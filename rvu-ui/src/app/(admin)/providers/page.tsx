"use client";

import RvuGate from "@/components/rvu/RvuGate";
import RvuProviderTable, { type ProviderRow } from "@/components/rvu/RvuProviderTable";
import { fetchRvuJson } from "@/components/rvu/rvuApi";
import { getRvuSessionUser } from "@/components/rvu/rvuSession";
import { toastError } from "@/components/rvu/toast";
import { useEffect, useMemo, useRef, useState } from "react";

export default function ProvidersPage() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | string>("All");
  const [statusOpen, setStatusOpen] = useState(false);
  const statusRef = useRef<HTMLDivElement | null>(null);
  const [rows, setRows] = useState<ProviderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "All" && r.status !== statusFilter) return false;
      if (!q) return true;
      return r.provider.toLowerCase().includes(q);
    });
  }, [rows, query, statusFilter]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const { res, data: json } = await fetchRvuJson<{ ok?: boolean; rows?: ProviderRow[]; detail?: string }>(
          "/api/rvu/providers",
          getRvuSessionUser()
        );
        if (!res.ok || !json.ok || !Array.isArray(json.rows)) {
          throw new Error(json.detail || `Failed to load providers (${res.status})`);
        }
        setRows(json.rows);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load providers";
        setLoadError(msg);
        toastError(msg);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (!statusOpen) return;
      const t = e.target as Node | null;
      if (t && statusRef.current && !statusRef.current.contains(t)) {
        setStatusOpen(false);
      }
    }
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [statusOpen]);

  const kpis = useMemo(() => {
    const totalProviders = rows.length;
    const utilRows = rows.filter((r) => r.utilization != null);
    const avgUtil = utilRows.length
      ? Math.round(utilRows.reduce((acc, r) => acc + (r.utilization as number), 0) / utilRows.length)
      : 0;
    const idleRisk = rows.filter((r) => r.status === "Idle Risk").length;
    const estRevenue = rows.reduce((acc, r) => acc + r.estRevenue, 0);
    return { totalProviders, avgUtil, idleRisk, estRevenue };
  }, [rows]);

  const statusOptions = useMemo(() => {
    const set = new Set(rows.map((r) => r.status).filter(Boolean));
    return ["All", ...Array.from(set).sort()];
  }, [rows]);

  return (
    <RvuGate>
      {() => (
        <div className="space-y-5">
          <section className="rounded-3xl border border-brand-300/30 bg-gradient-to-r from-brand-500/10 via-cyan-500/10 to-transparent p-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Providers Performance Board</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Sortable table with revenue/hour and visits/hour. Click a provider to drill down.
            </p>
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <KpiCard label="Providers" value={`${kpis.totalProviders}`} tone="brand" detail="Active NPs in roster" />
            <KpiCard label="Avg Utilization" value={`${kpis.avgUtil}%`} tone="emerald" detail="Shift health summary" />
            <KpiCard label="Idle Risk" value={`${kpis.idleRisk}`} tone="red" detail="Requires intervention" />
            <KpiCard label="Est. Revenue" value={`$${kpis.estRevenue}`} tone="cyan" detail="Today" />
          </section>

          <div className="rounded-3xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="relative z-10 flex flex-col gap-3 border-b border-gray-200 bg-gray-50/60 px-4 py-4 dark:border-gray-800 dark:bg-gray-900/30 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Providers</p>
                <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                  Click column headers to sort. Revenue per hour target: $150–200/hr.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">⌕</span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search provider..."
                    className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 sm:w-[220px]"
                  />
                </div>
                <div className="relative" ref={statusRef}>
                  <button
                    type="button"
                    onClick={() => setStatusOpen((v) => !v)}
                    className="flex h-10 w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 shadow-theme-xs sm:w-[180px]"
                  >
                    <span className="truncate">{statusFilter === "All" ? "All statuses" : statusFilter}</span>
                    <span className={`text-gray-400 ${statusOpen ? "rotate-180" : ""}`}>▾</span>
                  </button>
                  {statusOpen ? (
                    <div className="absolute right-0 top-11 z-[100] min-w-[180px] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900">
                      {statusOptions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setStatusFilter(s);
                            setStatusOpen(false);
                          }}
                          className={`block w-full px-4 py-2.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-white/5 ${
                            statusFilter === s ? "font-semibold text-brand-600" : "text-gray-700 dark:text-gray-200"
                          }`}
                        >
                          {s === "All" ? "All statuses" : s}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {loading ? (
              <div className="px-4 py-10 text-sm text-gray-600 dark:text-gray-400">Loading providers…</div>
            ) : loadError ? (
              <div className="px-4 py-10 text-sm text-red-600 dark:text-red-300">{loadError}</div>
            ) : (
              <div className="p-4">
                <RvuProviderTable rows={filtered} />
                {filtered.length === 0 && rows.length > 0 ? (
                  <p className="mt-4 text-center text-sm text-gray-500">No providers matched your filter.</p>
                ) : null}
              </div>
            )}
          </div>
        </div>
      )}
    </RvuGate>
  );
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
  tone: "brand" | "emerald" | "red" | "cyan";
}) {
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
      <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">{detail}</p>
    </article>
  );
}
