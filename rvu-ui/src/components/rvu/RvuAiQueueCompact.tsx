"use client";

import Link from "next/link";
import { rvuScopedUrl } from "./rvuApi";
import { getRvuActor, getRvuSessionUser } from "./rvuSession";
import { toastError, toastSuccess } from "./toast";
import { openEmrPatientChartUrl } from "./openemrChartUrl";

export type QueueRow = {
  id: number;
  patient_id: number;
  patient: string;
  suggested_cpt: string;
  confidence: string;
  reason: string;
  missing: string;
  status: string;
};

export default function RvuAiQueueCompact({
  rows,
  onUpdated,
}: {
  rows: QueueRow[];
  onUpdated?: () => void;
}) {
  const top = rows.filter((r) => r.status !== "Dismissed" && r.status !== "Approved").slice(0, 6);

  async function act(row: QueueRow, action: "approve" | "dismiss" | "review") {
    if (action === "review" && row.patient_id > 0) {
      const url = openEmrPatientChartUrl(row.patient_id);
      window.open(url, "_blank", "noopener,noreferrer");
    }
    try {
      const res = await fetch(rvuScopedUrl(`/api/rvu/ai-queue/${row.id}/${action}`, getRvuSessionUser()), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actor: getRvuActor(), patient_id: row.patient_id }),
      });
      const json = (await res.json()) as { ok?: boolean };
      if (!res.ok || !json.ok) throw new Error("Action failed");
      if (action === "approve") toastSuccess("Approved");
      if (action === "dismiss") toastSuccess("Dismissed");
      onUpdated?.();
    } catch {
      toastError("Action failed");
    }
  }

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">AI Coding Suggester</h2>
          <p className="text-xs text-gray-500">
            Monthly rules · open items only · Approve → today&apos;s encounter billing
          </p>
        </div>
        <Link href="/ai-coding/" className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-300">
          Full queue
        </Link>
      </div>
      {top.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">
          No open suggestions. Rules run when thresholds are met (call time, CCM, AWV, RPM).
        </p>
      ) : (
        <div className="space-y-2">
          {top.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-gray-100 p-3 dark:border-gray-800"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {r.patient || "Patient"} #{r.patient_id}
                  </p>
                  <p className="text-xs text-brand-600 dark:text-brand-300">
                    CPT {r.suggested_cpt} · {r.confidence}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => act(r, "approve")}
                    className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => act(r, "review")}
                    className="rounded-full border px-2 py-0.5 text-[10px] font-semibold text-gray-600 dark:text-gray-300"
                  >
                    Review
                  </button>
                  <button
                    type="button"
                    onClick={() => act(r, "dismiss")}
                    className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:text-red-300"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              <p className="mt-1 text-[11px] text-gray-600 dark:text-gray-400">{r.reason}</p>
              {r.missing ? (
                <p className="mt-0.5 text-[10px] text-amber-600 dark:text-amber-400">Missing: {r.missing}</p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
