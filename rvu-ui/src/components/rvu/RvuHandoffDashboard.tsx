"use client";

import RvuGate from "./RvuGate";
import RvuCptBarChart from "./charts/RvuCptBarChart";
import RvuUtilizationDonut from "./charts/RvuUtilizationDonut";
import RvuProviderTable, { type ProviderRow, RVU_SCHEDULE_REQUIRED_HINT } from "./RvuProviderTable";
import RvuAlertsSidebar, { type AlertRow } from "./RvuAlertsSidebar";
import RvuAiQueueCompact, { type QueueRow } from "./RvuAiQueueCompact";
import RvuProxyCatalog, { type ProxyCatalogRow } from "./RvuProxyCatalog";
import { fetchRvuJson } from "./rvuApi";
import { resolveCptBreakdownRows } from "./rvuCptBreakdown";
import { getRvuSessionUser } from "./rvuSession";
import { useCallback, useEffect, useMemo, useState } from "react";

const REFRESH_MS = 60_000;

type DashboardSummary = {
  ok?: boolean;
  kpis?: {
    revenue_today?: number;
    active_patients?: number;
    avg_revenue_per_patient?: number;
    np_utilization_pct?: number | null;
    np_utilization_available?: boolean;
    np_utilization_color?: string;
    schedule_message?: string | null;
    revenue_per_np?: number;
    revenue_per_hour?: number | null;
    visits_per_hour?: number | null;
    avg_visit_minutes?: number;
    monthly_run_rate?: number;
    idle_time_pct?: number | null;
  };
  utilization_mix?: { green: number; amber: number; red: number };
  cpt_top?: { cpt: string; count: number }[];
  cpt_breakdown?: { cpt: string; label: string; count: number; gap: boolean; eligible?: number; is_pdf_core?: boolean }[];
  cpt_eligible?: Record<string, number>;
  proxy_table?: ProxyCatalogRow[];
  providers?: ProviderRow[];
  meta?: { as_of?: string; conversion_factor?: number };
  detail?: string;
};

type PanelMetrics = {
  active_rpm_patients?: number;
  rpm_16_day_compliance_rate?: number;
  ccm_eligible_not_enrolled?: number;
};

export default function RvuHandoffDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [queue, setQueue] = useState<QueueRow[]>([]);
  const [panel, setPanel] = useState<PanelMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadAll = useCallback(async () => {
    setLoadError("");
    const session = getRvuSessionUser();
    try {
      const [sum, alert, queue, panel] = await Promise.all([
        fetchRvuJson<DashboardSummary & { detail?: string }>("/api/rvu/dashboard-summary", session),
        fetchRvuJson<{ ok?: boolean; rows?: AlertRow[]; detail?: string }>("/api/rvu/alerts", session),
        fetchRvuJson<{ ok?: boolean; rows?: QueueRow[]; detail?: string }>("/api/rvu/ai-queue", session),
        fetchRvuJson<PanelMetrics & { ok?: boolean; detail?: string }>("/api/rvu/panel-metrics", session),
      ]);
      const { res: sumRes, data: sumJson } = sum;
      const { data: alertJson } = alert;
      const { data: queueJson } = queue;
      const { data: panelJson } = panel;

      if (!sumRes.ok || !sumJson?.ok) {
        throw new Error(
          (sumJson as { detail?: string })?.detail || `Dashboard failed (${sumRes.status})`
        );
      }
      setSummary(sumJson);
      setAlerts(alertJson?.rows || []);
      setQueue(
        (queueJson?.rows || []).map((r) => ({
          id: Number(r.id),
          patient_id: Number(r.patient_id),
          patient: String(r.patient || ""),
          suggested_cpt: String(r.suggested_cpt || ""),
          confidence: String(r.confidence || ""),
          reason: String(r.reason || ""),
          missing: String(r.missing || ""),
          status: String(r.status || ""),
        }))
      );
      setPanel(panelJson?.ok ? panelJson : null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const t = setInterval(loadAll, REFRESH_MS);
    return () => clearInterval(t);
  }, [loadAll]);

  const codeRows = useMemo(
    () => resolveCptBreakdownRows(summary?.cpt_breakdown, summary?.cpt_top, summary?.cpt_eligible),
    [summary]
  );

  const kpis = summary?.kpis || {};
  const cf = Number(summary?.meta?.conversion_factor || 34.5);
  const utilAvailable =
    kpis.np_utilization_available !== false && kpis.np_utilization_pct != null && kpis.np_utilization_pct !== undefined;
  const utilPct = utilAvailable ? Number(kpis.np_utilization_pct) : 0;
  const utilColor =
    kpis.np_utilization_color ||
    (utilAvailable ? (utilPct >= 80 ? "green" : utilPct >= 60 ? "amber" : "red") : "gray");
  const scheduleHint = kpis.schedule_message || RVU_SCHEDULE_REQUIRED_HINT;
  const providers = summary?.providers || [];
  const mix = summary?.utilization_mix || { green: 0, amber: 0, red: 0 };

  return (
    <RvuGate>
      {(identity) => (
        <div className="space-y-4">
          <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-brand-900 via-brand-800 to-gray-900 p-5 shadow-theme-xl">
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-xl font-semibold text-white">RVU Dashboard</h1>
                <p className="mt-1 text-sm text-brand-100/90">
                  {identity.username} · {identity.facility_name || "Clinic"} (ID {identity.facility_id})
                  {summary?.meta?.as_of ? (
                    <span className="ml-2 text-brand-200/80">· Updated {new Date(summary.meta.as_of).toLocaleTimeString()}</span>
                  ) : null}
                </p>
              </div>
              <p className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white">
                NP approval required · No auto-billing
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Total Revenue Today"
              value={formatUsd(Number(kpis.revenue_today || 0))}
              note={`Cleared billing only · CF $${cf.toFixed(2)}`}
            />
            <KpiCard label="Active Patients" value={formatInt(Number(kpis.active_patients || 0))} note="Encounters + billed today" />
            <KpiCard
              label="Avg Revenue / Patient"
              value={formatUsd(Number(kpis.avg_revenue_per_patient || 0))}
              note="Revenue ÷ active patients"
            />
            <KpiCard
              label="NP Utilization"
              value={utilAvailable ? `${utilPct}%` : "—"}
              note={
                utilAvailable
                  ? utilPct >= 80
                    ? "On target (≥80%)"
                    : `Idle ~${Number(kpis.idle_time_pct ?? 0)}%`
                  : scheduleHint
              }
              accent={utilColor}
            />
          </section>

          <section className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
            <MiniStat
              label="Rev / hour"
              value={
                kpis.revenue_per_hour != null ? formatUsd(Number(kpis.revenue_per_hour)) : "—"
              }
            />
            <MiniStat
              label="Visits / hour"
              value={kpis.visits_per_hour != null ? String(Number(kpis.visits_per_hour).toFixed(1)) : "—"}
            />
            <MiniStat label="Rev / NP" value={formatUsd(Number(kpis.revenue_per_np || 0))} />
            <MiniStat label="Run rate / mo" value={formatUsd(Number(kpis.monthly_run_rate || 0))} />
            <MiniStat label="Active RPM" value={String(panel?.active_rpm_patients ?? 0)} />
            <MiniStat label="16-day RPM" value={`${panel?.rpm_16_day_compliance_rate ?? 0}%`} />
            <MiniStat label="CCM gap" value={String(panel?.ccm_eligible_not_enrolled ?? 0)} />
          </section>

          <section className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12 xl:min-h-[340px]">
            <div className="flex h-full min-h-[340px] flex-col rounded-3xl border border-gray-200 bg-white p-4 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03] xl:col-span-4">
              <h2 className="mb-2 shrink-0 text-sm font-semibold text-gray-900 dark:text-white">NP Utilization Mix</h2>
              <p className="mb-3 shrink-0 text-xs text-gray-500">Providers by utilization band today</p>
              <div className="shrink-0 rounded-2xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
                <RvuUtilizationDonut
                  green={Number(mix.green || 0)}
                  amber={Number(mix.amber || 0)}
                  red={Number(mix.red || 0)}
                />
              </div>
            </div>

            <section className="flex h-full min-h-[340px] flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03] xl:col-span-8">
              <div className="shrink-0 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Providers (Today)</h2>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{providers.length} active · scroll for more</p>
              </div>
              <div className="relative min-h-0 flex-1 basis-0">
                <div className="absolute inset-0 overflow-auto custom-scrollbar overscroll-contain">
                  <RvuProviderTable rows={providers} compact fill />
                </div>
              </div>
            </section>
          </section>

          <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
            <div className="space-y-4 xl:col-span-8">
              <section className="rounded-3xl border border-gray-200 bg-white p-4 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
                <h2 className="mb-3 text-base font-semibold text-gray-900 dark:text-white">CPT Code Breakdown</h2>
                <RvuCptBarChart data={codeRows.map((r) => ({ cpt: r.cpt, count: r.count, gap: r.gap }))} />
                <p className="mt-2 text-xs text-gray-500">
                  Core RVU codes always shown. Red = eligible patients not cleared-billed today. Counts use
                  Billing Manager cleared lines only (fee from OpenEMR billing / fee schedule).
                </p>
                {(summary?.proxy_table?.length ?? 0) > 0 ? (
                  <RvuProxyCatalog
                    rows={summary?.proxy_table ?? []}
                    conversionFactor={summary?.meta?.conversion_factor}
                  />
                ) : null}
              </section>

              <RvuAiQueueCompact rows={queue} onUpdated={loadAll} />
            </div>

            <div className="flex min-h-0 xl:col-span-4">
              <RvuAlertsSidebar rows={alerts} className="h-full max-h-[560px]" />
            </div>
          </div>

          {loading ? <p className="text-sm text-gray-500">Loading…</p> : null}
          {loadError ? <p className="text-sm text-red-600">{loadError}</p> : null}
        </div>
      )}
    </RvuGate>
  );
}

function KpiCard({
  label,
  value,
  note,
  accent,
}: {
  label: string;
  value: string;
  note: string;
  accent?: string;
}) {
  const border =
    accent === "green"
      ? "border-emerald-300/40"
      : accent === "amber"
      ? "border-amber-300/40"
      : accent === "red"
      ? "border-red-300/40"
      : "border-gray-200/70 dark:border-gray-800";
  return (
    <article className={`rounded-3xl border bg-white p-5 shadow-theme-sm dark:bg-white/[0.03] ${border}`}>
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <h3 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{value}</h3>
      <p className="mt-1 text-xs text-gray-500">{note}</p>
    </article>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <article className="flex min-h-[4rem] min-w-0 flex-col justify-center rounded-xl border border-gray-200 bg-white px-3 py-2.5 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
      <p className="text-[11px] font-medium leading-tight text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-gray-900 dark:text-white">{value}</p>
    </article>
  );
}

function formatUsd(v: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    Number.isFinite(v) ? v : 0
  );
}

function formatInt(v: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Number.isFinite(v) ? v : 0);
}
