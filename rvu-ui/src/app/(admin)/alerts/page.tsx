"use client";

import RvuGate from "@/components/rvu/RvuGate";
import { fetchRvuJson } from "@/components/rvu/rvuApi";
import { getRvuSessionUser } from "@/components/rvu/rvuSession";
import { toastError } from "@/components/rvu/toast";
import { useEffect, useMemo, useRef, useState } from "react";

type Priority = "High" | "Medium" | "Low";
type Source = "RPM" | "CCM" | "E/M" | "Ops";
type AlertRow = {
  id: string;
  priority: Priority;
  item: string;
  detail: string;
  owner: string;
  due: string;
  source: Source;
  created_at?: string;
};

export default function AlertsPage() {
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState<"All" | Priority>("All");
  const [source, setSource] = useState<"All" | Source>("All");
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const priorityRef = useRef<HTMLDivElement | null>(null);
  const sourceRef = useRef<HTMLDivElement | null>(null);
  const [rows, setRows] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>("");

  useEffect(() => {
    function onDown(e: MouseEvent) {
      const t = e.target as Node | null;
      if (priorityOpen && t && priorityRef.current && !priorityRef.current.contains(t)) setPriorityOpen(false);
      if (sourceOpen && t && sourceRef.current && !sourceRef.current.contains(t)) setSourceOpen(false);
    }
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [priorityOpen, sourceOpen]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const { res, data: json } = await fetchRvuJson<{ ok?: boolean; rows?: AlertRow[]; detail?: string }>(
          "/api/rvu/alerts",
          getRvuSessionUser()
        );
        if (!res.ok || !json.ok || !Array.isArray(json.rows)) {
          throw new Error(json.detail || `Failed to load alerts (${res.status})`);
        }
        setRows(json.rows);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load alerts";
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
      if (priority !== "All" && r.priority !== priority) return false;
      if (source !== "All" && r.source !== source) return false;
      if (!q) return true;
      return (
        r.item.toLowerCase().includes(q) ||
        r.detail.toLowerCase().includes(q) ||
        r.owner.toLowerCase().includes(q)
      );
    });
  }, [rows, query, priority, source]);

  const kpis = useMemo(() => {
    const high = rows.filter((r) => r.priority === "High").length;
    const medium = rows.filter((r) => r.priority === "Medium").length;
    const low = rows.filter((r) => r.priority === "Low").length;
    return { high, medium, low, total: rows.length };
  }, [rows]);

  return (
    <RvuGate>
      {() => (
        <div className="space-y-5">
          <section className="rounded-3xl border border-red-300/30 bg-gradient-to-r from-red-500/10 via-orange-500/10 to-transparent p-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Operational Alerts</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              High-risk compliance and productivity events requiring near-term action.
            </p>
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <KpiCard label="Total Alerts" value={`${kpis.total}`} tone="brand" detail="Overview" />
            <KpiCard label="High" value={`${kpis.high}`} tone="red" detail="Immediate action" />
            <KpiCard label="Medium" value={`${kpis.medium}`} tone="amber" detail="This week" />
            <KpiCard label="Low" value={`${kpis.low}`} tone="cyan" detail="Monitor" />
          </section>

          <div className="rounded-3xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="relative z-10 flex flex-col gap-3 border-b border-gray-200 bg-gray-50/60 px-4 py-4 dark:border-gray-800 dark:bg-gray-900/30 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Alerts</p>
                <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                  Operational/compliance issues. This list is for action routing, not auto‑billing.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">⌕</span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search alerts..."
                    className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 sm:w-[220px]"
                  />
                </div>

                <div className="relative" ref={priorityRef}>
                  <button
                    type="button"
                    onClick={() => setPriorityOpen((v) => !v)}
                    className="flex h-10 w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90 dark:focus:border-brand-800 sm:w-[160px]"
                    aria-haspopup="listbox"
                    aria-expanded={priorityOpen}
                  >
                    <span className="truncate">{priority === "All" ? "All priority" : priority}</span>
                    <span className={`text-gray-400 transition-transform ${priorityOpen ? "rotate-180" : ""}`}>▾</span>
                  </button>
                  {priorityOpen && (
                    <div
                      role="listbox"
                      className="absolute right-0 top-11 z-[100] w-[220px] overflow-hidden rounded-2xl border border-white/10 bg-gray-950/95 shadow-theme-xl backdrop-blur"
                    >
                      <FilterOption active={priority === "All"} label="All priority" dot="bg-white/30" onSelect={() => { setPriority("All"); setPriorityOpen(false); }} />
                      <FilterOption active={priority === "High"} label="High" dot="bg-red-500" onSelect={() => { setPriority("High"); setPriorityOpen(false); }} />
                      <FilterOption active={priority === "Medium"} label="Medium" dot="bg-amber-500" onSelect={() => { setPriority("Medium"); setPriorityOpen(false); }} />
                      <FilterOption active={priority === "Low"} label="Low" dot="bg-cyan-500" onSelect={() => { setPriority("Low"); setPriorityOpen(false); }} />
                    </div>
                  )}
                </div>

                <div className="relative" ref={sourceRef}>
                  <button
                    type="button"
                    onClick={() => setSourceOpen((v) => !v)}
                    className="flex h-10 w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90 dark:focus:border-brand-800 sm:w-[150px]"
                    aria-haspopup="listbox"
                    aria-expanded={sourceOpen}
                  >
                    <span className="truncate">{source === "All" ? "All source" : source}</span>
                    <span className={`text-gray-400 transition-transform ${sourceOpen ? "rotate-180" : ""}`}>▾</span>
                  </button>
                  {sourceOpen && (
                    <div
                      role="listbox"
                      className="absolute right-0 top-11 z-[100] w-[220px] overflow-hidden rounded-2xl border border-white/10 bg-gray-950/95 shadow-theme-xl backdrop-blur"
                    >
                      <FilterOption active={source === "All"} label="All source" dot="bg-white/30" onSelect={() => { setSource("All"); setSourceOpen(false); }} />
                      <FilterOption active={source === "RPM"} label="RPM" dot="bg-cyan-500" onSelect={() => { setSource("RPM"); setSourceOpen(false); }} />
                      <FilterOption active={source === "CCM"} label="CCM" dot="bg-emerald-500" onSelect={() => { setSource("CCM"); setSourceOpen(false); }} />
                      <FilterOption active={source === "E/M"} label="E/M" dot="bg-violet-500" onSelect={() => { setSource("E/M"); setSourceOpen(false); }} />
                      <FilterOption active={source === "Ops"} label="Ops" dot="bg-amber-500" onSelect={() => { setSource("Ops"); setSourceOpen(false); }} />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {loading ? (
              <div className="px-4 py-8 text-sm text-gray-600 dark:text-gray-400">Loading alerts…</div>
            ) : loadError ? (
              <div className="px-4 py-8 text-sm text-red-600 dark:text-red-300">{loadError}</div>
            ) : null}

            {/* Table-only scroll */}
            <div className="max-h-[420px] w-full max-w-full overflow-auto rounded-b-3xl">
              <table className="w-full min-w-[980px]">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80 dark:border-gray-700 dark:bg-gray-900/40">
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Priority</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Source</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Alert</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Detail</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Owner</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Due</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Next Step</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-b border-gray-100 transition-colors hover:bg-gray-50/70 dark:border-gray-800 dark:hover:bg-white/[0.02]">
                      <td className="px-4 py-4">
                        <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${priorityBadge(r.priority)}`}>
                          {r.priority}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{r.source}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">{r.item}</td>
                      <td className="px-4 py-4 text-sm text-gray-700 dark:text-gray-300">
                        <div className="max-w-[460px] truncate">{r.detail}</div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{r.owner}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{r.due}</td>
                      <td className="px-4 py-4">
                        <span className="inline-flex whitespace-nowrap rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-gray-200">
                          Review in OpenEMR
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
                        No alerts matched your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-gray-200 bg-gray-50/60 px-4 py-3 text-xs text-gray-600 dark:border-gray-800 dark:bg-gray-900/30 dark:text-gray-400">
              Compliance: alerts are operational signals only. No billing is triggered automatically.
            </div>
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
  tone: "brand" | "red" | "amber" | "cyan";
}) {
  const toneClass =
    tone === "red"
      ? "border-red-200/30 from-red-500/10"
      : tone === "amber"
      ? "border-amber-200/30 from-amber-500/10"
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

function FilterOption({
  label,
  active,
  dot,
  onSelect,
}: {
  label: string;
  active: boolean;
  dot: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      onClick={onSelect}
      className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors ${
        active ? "bg-white/10 text-white" : "text-white/80 hover:bg-white/5"
      }`}
    >
      <span className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
        <span>{label}</span>
      </span>
      {active ? <span className="text-xs text-white/70">Selected</span> : null}
    </button>
  );
}

function priorityBadge(p: Priority) {
  if (p === "High") return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300";
  if (p === "Medium") return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300";
  return "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300";
}

