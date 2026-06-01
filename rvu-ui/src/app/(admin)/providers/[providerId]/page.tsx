"use client";

import RvuGate from "@/components/rvu/RvuGate";
import { fetchRvuJson } from "@/components/rvu/rvuApi";
import { getRvuSessionUser } from "@/components/rvu/rvuSession";
import { toastError } from "@/components/rvu/toast";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type ProviderDetail = {
  ok?: boolean;
  provider?: {
    provider_id: number;
    display_name: string;
    username: string;
    facility_id?: number | null;
    active: boolean;
  };
  kpis?: {
    patients_today: number;
    minutes_billed: number;
    wrvus: number;
    est_revenue: number;
    utilization: number | null;
    utilization_available?: boolean;
    schedule_required?: boolean;
    schedule_message?: string | null;
    revenue_per_hour?: number;
    visits_per_hour?: number;
    encounters_today?: number;
    avg_visit_minutes?: number;
  };
  detail?: string;
};

type PatientRow = {
  patient_id: number;
  patient_name: string;
  call_minutes_month: number;
  care_minutes_month: number;
  billable_minutes_month: number;
  rpm_days_month: number;
  rpm_compliant: boolean;
};

export default function ProviderDetailPage() {
  const routeParams = useParams();
  const providerId = Number(
    (Array.isArray(routeParams.providerId) ? routeParams.providerId[0] : routeParams.providerId) || 0
  );
  const [data, setData] = useState<ProviderDetail | null>(null);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        if (!providerId || Number.isNaN(providerId)) throw new Error("Invalid provider id");
        const session = getRvuSessionUser();
        const [detailRes, patientsRes] = await Promise.all([
          fetchRvuJson<ProviderDetail>(`/api/rvu/providers/${providerId}`, session),
          fetchRvuJson<{ ok?: boolean; rows?: PatientRow[] }>(
            `/api/rvu/providers/${providerId}/patients`,
            session
          ),
        ]);
        const { res, data: json } = detailRes;
        const { data: pjson } = patientsRes;
        if (!res.ok || !json.ok || !json.provider) {
          throw new Error(json.detail || `Failed to load provider (${res.status})`);
        }
        setData(json);
        setPatients(pjson?.rows || []);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load provider";
        setLoadError(msg);
        toastError(msg);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [providerId]);

  const title = data?.provider?.display_name || "Provider";
  const k = data?.kpis;

  const initials = useMemo(() => {
    const raw = (data?.provider?.display_name || "").trim();
    if (!raw) return "NP";
    const parts = raw.replace(",", " ").split(/\s+/).filter(Boolean);
    const a = parts[0]?.[0] || "N";
    const b = parts[1]?.[0] || "P";
    return `${a}${b}`.toUpperCase();
  }, [data?.provider?.display_name]);

  return (
    <RvuGate>
      {() => (
        <div className="space-y-5">
          <section className="rounded-3xl border border-brand-300/30 bg-gradient-to-r from-brand-500/10 via-cyan-500/10 to-transparent p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-gradient-to-br from-brand-500/25 to-cyan-500/10 text-sm font-bold text-white shadow-theme-xs">
                  {initials}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
                  <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">Provider drill-down</p>
                </div>
              </div>
              <Link
                href="/providers/"
                className="inline-flex h-10 items-center rounded-xl border border-white/10 bg-white/[0.03] px-4 text-sm font-semibold text-gray-800 shadow-theme-xs hover:bg-white/[0.06] dark:text-white"
              >
                Back to Providers
              </Link>
            </div>
          </section>

          {loading ? (
            <div className="rounded-3xl border border-gray-200 bg-white p-6 text-sm text-gray-600 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
              Loading provider…
            </div>
          ) : loadError ? (
            <div className="rounded-3xl border border-red-300/30 bg-red-500/10 p-6 text-sm text-red-700 dark:text-red-200">
              {loadError}
            </div>
          ) : (
            <>
              <section className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-8">
                <KpiCard label="Patients" value={`${k?.patients_today ?? 0}`} detail="Today" tone="cyan" />
                <KpiCard label="Visits" value={`${k?.encounters_today ?? 0}`} detail="Encounters today" tone="cyan" />
                <KpiCard label="Minutes" value={`${k?.minutes_billed ?? 0}`} detail="Today" tone="emerald" />
                <KpiCard label="wRVUs" value={`${(k?.wrvus ?? 0).toFixed(1)}`} detail="Today" tone="brand" />
                <KpiCard label="Est. Revenue" value={`$${k?.est_revenue ?? 0}`} detail="Today" tone="violet" />
                <KpiCard label="Avg visit" value={`${k?.avg_visit_minutes ?? 0} min`} detail="Today" tone="cyan" />
                <KpiCard label="Revenue / hr" value={`$${Math.round(k?.revenue_per_hour ?? 0)}`} detail="Target $150–200" tone="brand" />
                <KpiCard label="Visits / hr" value={`${(k?.visits_per_hour ?? 0).toFixed(1)}`} detail="Today" tone="emerald" />
                <KpiCard
                  label="Utilization"
                  value={
                    k?.utilization_available === false || k?.utilization == null
                      ? "—"
                      : `${k?.utilization ?? 0}%`
                  }
                  detail={
                    k?.schedule_message ||
                    (k?.utilization_available !== false ? "Today" : "Add OpenEMR Calendar for today")
                  }
                  tone="amber"
                />
              </section>

              <div className="rounded-3xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
                <div className="border-b border-gray-200 bg-gray-50/60 px-4 py-4 dark:border-gray-800 dark:bg-gray-900/30">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">Patients Today</p>
                  <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                    Month call minutes and RPM device transmission days.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-left text-xs uppercase text-gray-500 dark:border-gray-700">
                        <th className="px-4 py-2">Patient</th>
                        <th className="px-4 py-2">Call min</th>
                        <th className="px-4 py-2">Care min</th>
                        <th className="px-4 py-2">Billable</th>
                        <th className="px-4 py-2">RPM days</th>
                        <th className="px-4 py-2">16-day</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patients.map((p) => (
                        <tr key={p.patient_id} className="border-b border-gray-100 dark:border-gray-800">
                          <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                            {p.patient_name || "—"} #{p.patient_id}
                          </td>
                          <td className="px-4 py-3">{p.call_minutes_month}</td>
                          <td className="px-4 py-3">{p.care_minutes_month ?? 0}</td>
                          <td className="px-4 py-3 font-medium">{p.billable_minutes_month ?? p.call_minutes_month}</td>
                          <td className="px-4 py-3">{p.rpm_days_month}</td>
                          <td className="px-4 py-3">
                            {p.rpm_compliant ? (
                              <span className="text-emerald-600">Met</span>
                            ) : (
                              <span className="text-amber-600">Below</span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {patients.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                            No encounters for this provider today.
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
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
  tone: "brand" | "emerald" | "cyan" | "violet" | "amber";
}) {
  const toneClass =
    tone === "emerald"
      ? "border-emerald-200/30 from-emerald-500/10"
      : tone === "cyan"
      ? "border-cyan-200/30 from-cyan-500/10"
      : tone === "violet"
      ? "border-violet-200/30 from-violet-500/10"
      : tone === "amber"
      ? "border-amber-200/30 from-amber-500/10"
      : "border-brand-200/30 from-brand-500/10";

  return (
    <article className={`rounded-3xl border bg-gradient-to-br ${toneClass} to-transparent p-5 shadow-theme-sm dark:border-gray-800`}>
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{value}</p>
      <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">{detail}</p>
    </article>
  );
}
