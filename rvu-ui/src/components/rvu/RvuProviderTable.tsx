"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type ProviderRow = {
  provider_id?: number;
  provider: string;
  patientsToday: number;
  encountersToday: number;
  minutesBilled: number;
  minutesRemaining?: number | null;
  wrvus: number;
  estRevenue: number;
  utilization: number | null;
  utilizationAvailable?: boolean;
  scheduleRequired?: boolean;
  scheduleMessage?: string | null;
  scheduledMinutes?: number;
  revenuePerHour?: number | null;
  visitsPerHour?: number | null;
  avgVisitMinutes?: number;
  status: string;
};

type SortKey =
  | "provider"
  | "patientsToday"
  | "encountersToday"
  | "minutesBilled"
  | "minutesRemaining"
  | "wrvus"
  | "estRevenue"
  | "revenuePerHour"
  | "visitsPerHour"
  | "avgVisitMinutes"
  | "utilization";

export default function RvuProviderTable({
  rows,
  compact,
  fill,
}: {
  rows: ProviderRow[];
  compact?: boolean;
  fill?: boolean;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("estRevenue");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "string" && typeof bv === "string") {
        return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      const na = Number(av) || 0;
      const nb = Number(bv) || 0;
      return sortDir === "asc" ? na - nb : nb - na;
    });
    return copy;
  }, [rows, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  if (!rows.length) {
    return (
      <p
        className={`text-center text-sm text-gray-500 dark:text-gray-400 ${
          fill ? "flex min-h-full items-center justify-center py-6" : "py-6"
        }`}
      >
        No provider activity recorded for today.
      </p>
    );
  }

  const cols: { key: SortKey; label: string }[] = [
    { key: "provider", label: "Provider" },
    { key: "patientsToday", label: "Patients" },
    { key: "encountersToday", label: "Visits" },
    { key: "minutesBilled", label: "Billable / Sched" },
    { key: "minutesRemaining", label: "Remaining" },
    { key: "wrvus", label: "wRVUs" },
    { key: "estRevenue", label: "Est. Revenue" },
    { key: "revenuePerHour", label: "Rev/hr" },
    { key: "visitsPerHour", label: "Visits/hr" },
    { key: "avgVisitMinutes", label: "Avg visit" },
    { key: "utilization", label: "Utilization" },
  ];

  const table = (
      <table className="w-full min-w-[1080px] text-left text-sm">
        <thead className="sticky top-0 z-10 bg-white dark:bg-gray-950">
          <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500 dark:border-gray-700">
            {cols.map((c) => (
              <th key={c.key} className="px-3 py-2">
                <button
                  type="button"
                  onClick={() => toggleSort(c.key)}
                  className="inline-flex items-center gap-1 hover:text-brand-600 dark:hover:text-brand-400"
                >
                  {c.label}
                  {sortKey === c.key ? <span className="text-brand-500">{sortDir === "asc" ? "↑" : "↓"}</span> : null}
                </button>
              </th>
            ))}
            <th className="px-3 py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr
              key={String(r.provider_id ?? r.provider)}
              className="border-b border-gray-100 dark:border-gray-800"
            >
              <td className="px-3 py-3 font-medium text-gray-900 dark:text-white">
                {r.provider_id ? (
                  <Link href={`/providers/${r.provider_id}/`} className="hover:underline">
                    {r.provider}
                  </Link>
                ) : (
                  r.provider
                )}
              </td>
              <td className="px-3 py-3 text-gray-700 dark:text-gray-300">{r.patientsToday}</td>
              <td className="px-3 py-3 text-gray-700 dark:text-gray-300">{r.encountersToday ?? 0}</td>
              <td className="px-3 py-3 text-gray-700 dark:text-gray-300">
                {r.scheduledMinutes && r.scheduledMinutes > 0 ? (
                  <span title="Billable minutes / calendar scheduled minutes today">
                    <span className="font-medium text-gray-900 dark:text-white">{r.minutesBilled}</span>
                    <span className="text-gray-400"> / </span>
                    <span>{r.scheduledMinutes}</span>
                  </span>
                ) : (
                  <span title="No calendar schedule today">{r.minutesBilled}</span>
                )}
              </td>
              <td className="px-3 py-3 text-gray-700 dark:text-gray-300">
                {r.scheduledMinutes && r.scheduledMinutes > 0 ? (
                  <span
                    className={
                      (r.minutesRemaining ?? 0) > 0
                        ? "font-medium text-amber-700 dark:text-amber-300"
                        : "text-emerald-700 dark:text-emerald-300"
                    }
                    title="Scheduled minus billable (calendar)"
                  >
                    {r.minutesRemaining ?? 0}
                  </span>
                ) : (
                  "—"
                )}
              </td>
              <td className="px-3 py-3 text-gray-700 dark:text-gray-300">{r.wrvus.toFixed(1)}</td>
              <td className="px-3 py-3 text-gray-700 dark:text-gray-300">${Math.round(r.estRevenue)}</td>
              <td className="px-3 py-3 text-gray-700 dark:text-gray-300">
                {r.revenuePerHour != null ? `$${Math.round(r.revenuePerHour)}` : "—"}
              </td>
              <td className="px-3 py-3 text-gray-700 dark:text-gray-300">
                {r.visitsPerHour != null ? r.visitsPerHour.toFixed(1) : "—"}
              </td>
              <td className="px-3 py-3 text-gray-700 dark:text-gray-300">{(r.avgVisitMinutes ?? 0).toFixed(0)}</td>
              <td className="px-3 py-3">
                {r.scheduleRequired || r.utilization == null ? (
                  <span
                    className="max-w-[140px] text-xs font-medium leading-snug text-amber-700 dark:text-amber-300"
                    title={r.scheduleMessage || "Add today's appointments in OpenEMR Calendar."}
                  >
                    Schedule calendar first
                  </span>
                ) : (
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${utilClass(r.utilization)}`}>
                    {r.utilization}%
                  </span>
                )}
              </td>
              <td className="px-3 py-3 text-xs text-gray-600 dark:text-gray-400">{r.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
  );

  if (fill) {
    return table;
  }

  return (
    <div
      className={
        compact ? "max-h-[320px] overflow-x-auto overflow-y-auto custom-scrollbar" : "overflow-x-auto"
      }
    >
      {table}
    </div>
  );
}

function utilClass(util: number) {
  if (util >= 80) return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
  if (util >= 60) return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
  return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";
}

export const RVU_SCHEDULE_REQUIRED_HINT =
  "No schedule on calendar for today — add appointments in OpenEMR Calendar first.";
