"use client";

import RvuGate from "@/components/rvu/RvuGate";
import { toastError, toastSuccess } from "@/components/rvu/toast";
import { Dropdown } from "@/components/ui/dropdown/Dropdown";
import { DropdownItem } from "@/components/ui/dropdown/DropdownItem";
import { MoreDotIcon } from "@/icons";
import Swal from "sweetalert2";
import { rvuScopedUrl } from "@/components/rvu/rvuApi";
import { getRvuActor, getRvuSessionUser, getRvuUid } from "@/components/rvu/rvuSession";
import { openEmrPatientChartUrl } from "@/components/rvu/openemrChartUrl";
import { useEffect, useMemo, useRef, useState } from "react";

type Confidence = "HIGH" | "MEDIUM" | "LOW";
type QueueStatus = "Needs Review" | "Ready" | "Blocked";

type QueueRow = {
  id: number;
  patient_id: number;
  encounter_id: number;
  patient: string;
  patientId: string;
  suggestedCpt: string;
  confidence: Confidence;
  reason: string;
  missing: string;
  status: QueueStatus | "Approved" | "Dismissed";
};

type QueueApiRow = {
  id?: number | string;
  patient?: string;
  patient_id?: number | string;
  encounter_id?: number | string;
  suggested_cpt?: string;
  suggestedCpt?: string;
  confidence?: string;
  reason?: string;
  missing?: string;
  status?: string;
};

export default function AiCodingQueuePage() {
  const [query, setQuery] = useState("");
  const [confidence, setConfidence] = useState<"All" | Confidence>("All");
  const [confidenceOpen, setConfidenceOpen] = useState(false);
  const confidenceRef = useRef<HTMLDivElement | null>(null);
  const [rows, setRows] = useState<QueueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>("");
  const [busyId, setBusyId] = useState<number | null>(null);
  // const [refreshing, setRefreshing] = useState(false); // Refresh suggestions — disabled for now
  // Analyze encounter (Claude) — disabled until live QA
  // const [claudeBusy, setClaudeBusy] = useState(false);
  // const [manualPid, setManualPid] = useState("");
  // const [manualEid, setManualEid] = useState("");
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  /* type ClaudeSuggestion = { code?: string; confidence?: string; reason?: string; missing?: string };

  async function runClaudeAnalyze(patientId: number, encounterId: number) {
    ...
  }
  */

  /* Refresh suggestions — disabled until live QA (re-enable when client wants manual re-run).
  async function refreshSuggestions() {
    setRefreshing(true);
    try {
      const res = await fetch(rvuScopedUrl("/api/rvu/suggestions/refresh", getRvuSessionUser()), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ include_claude: true }),
      });
      const json = (await res.json()) as { ok?: boolean; detail?: string };
      if (!res.ok || !json.ok) throw new Error(json.detail || "Refresh failed");
      toastSuccess("Suggestions refreshed (rules + Claude)");
      const q = await fetch(rvuScopedUrl("/api/rvu/ai-queue", getRvuSessionUser()));
      const qj = (await q.json()) as { ok?: boolean; rows?: QueueApiRow[] };
      if (qj.ok && Array.isArray(qj.rows)) {
        setRows(
          qj.rows.map((r) => ({
            id: Number(r.id) || 0,
            patient_id: Number(r.patient_id) || 0,
            encounter_id: Number(r.encounter_id) || 0,
            patient: String(r.patient || "Patient"),
            patientId: r.patient_id ? `#${r.patient_id}` : "#—",
            suggestedCpt: String(r.suggested_cpt || r.suggestedCpt || ""),
            confidence: (String(r.confidence || "MEDIUM").toUpperCase() as Confidence) || "MEDIUM",
            reason: String(r.reason || ""),
            missing: String(r.missing || ""),
            status: String(r.status || "Needs Review") as QueueRow["status"],
          }))
        );
      }
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Refresh failed");
    } finally {
      setRefreshing(false);
    }
  }
  */

  useEffect(() => {
    function onDown(e: MouseEvent) {
      const t = e.target as Node | null;
      if (confidenceOpen && t && confidenceRef.current && !confidenceRef.current.contains(t)) {
        setConfidenceOpen(false);
      }
      if (openMenuId !== null && t && !(t as HTMLElement).closest?.("[data-queue-actions]")) {
        setOpenMenuId(null);
      }
    }
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [confidenceOpen, openMenuId]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const res = await fetch(rvuScopedUrl("/api/rvu/ai-queue", getRvuSessionUser()));
        const json = (await res.json()) as { ok?: boolean; rows?: QueueApiRow[]; detail?: string };
        if (!res.ok || !json.ok || !Array.isArray(json.rows)) {
          throw new Error(json.detail || `Failed to load queue (${res.status})`);
        }
        const normalized: QueueRow[] = json.rows
          .filter((r) => {
            const st = String(r.status || "").trim();
            return st !== "Approved" && st !== "Dismissed";
          })
          .map((r) => ({
            id: Number(r.id) || 0,
            patient_id: Number(r.patient_id) || 0,
            encounter_id: Number(r.encounter_id) || 0,
            patient: String(r.patient || "Patient"),
            patientId: r.patient_id ? `#${r.patient_id}` : "#—",
            suggestedCpt: String(r.suggested_cpt || r.suggestedCpt || ""),
            confidence: (String(r.confidence || "MEDIUM").toUpperCase() as Confidence) || "MEDIUM",
            reason: String(r.reason || ""),
            missing: String(r.missing || ""),
            status: String(r.status || "Needs Review") as QueueRow["status"],
          }));
        setRows(normalized);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load queue";
        setLoadError(msg);
        toastError(msg);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function act(row: QueueRow, action: "approve" | "dismiss" | "review") {
    if (action === "approve" || action === "dismiss") {
      const verb = action === "approve" ? "Approve" : "Dismiss";
      const result = await Swal.fire({
        title: `${verb} suggestion?`,
        html: `<div style="text-align:left; line-height:1.35">
          <div><strong>CPT:</strong> ${escapeHtml(row.suggestedCpt)}</div>
          <div><strong>Confidence:</strong> ${escapeHtml(row.confidence)}</div>
          <div style="margin-top:8px; color:#9CA3AF; font-size:12px">
            Approve adds this CPT to the patient&apos;s OpenEMR <strong>billing</strong> for today&apos;s encounter (pending claim). Claims are not auto-submitted.
          </div>
        </div>`,
        icon: action === "approve" ? "question" : "warning",
        showCancelButton: true,
        confirmButtonText: verb,
        cancelButtonText: "Cancel",
        confirmButtonColor: action === "approve" ? "#10B981" : "#EF4444",
        background: "#0B1220",
        color: "#F9FAFB",
      });
      if (!result.isConfirmed) return;
    }

    if (action === "review") {
      if (row.patient_id > 0) {
        // Best-effort OpenEMR chart link
        const url = openEmrPatientChartUrl(row.patient_id, {
          encounterId: row.encounter_id > 0 ? row.encounter_id : undefined,
        });
        window.open(url, "_blank", "noopener,noreferrer");
        toastSuccess("Opening chart in OpenEMR");
      } else {
        await Swal.fire({
          title: "Chart link unavailable",
          text: "This queue item has no patient id yet. Once we generate suggestions from real OpenEMR/RPM data, Review Chart will open the patient chart automatically.",
          icon: "info",
          confirmButtonText: "OK",
          background: "#0B1220",
          color: "#F9FAFB",
        });
      }
      // Still audit the review action
    }

    setBusyId(row.id);
    setLoadError("");
    try {
      const res = await fetch(rvuScopedUrl(`/api/rvu/ai-queue/${row.id}/${action}`, getRvuSessionUser()), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actor: getRvuActor(),
          uid: getRvuUid(),
          patient_id: row.patient_id,
          encounter_id: row.encounter_id,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        detail?: string;
        billing?: { message?: string; duplicate?: boolean; encounter_id?: number };
      };
      if (!res.ok || !json.ok) throw new Error(json.detail || `Action failed (${res.status})`);

      if (action === "approve" || action === "dismiss") {
        setRows((prev) => prev.filter((r) => r.id !== row.id));
      }
      if (action === "approve") {
        const msg = json.billing?.message || "Suggestion approved — billing updated";
        toastSuccess(json.billing?.duplicate ? `Already on billing: ${row.suggestedCpt}` : msg);
      }
      if (action === "dismiss") toastSuccess("Suggestion dismissed");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Action failed";
      setLoadError(msg);
      toastError(msg);
    } finally {
      setBusyId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (confidence !== "All" && r.confidence !== confidence) return false;
      if (!q) return true;
      return (
        r.patient.toLowerCase().includes(q) ||
        r.patientId.toLowerCase().includes(q) ||
        r.suggestedCpt.toLowerCase().includes(q)
      );
    });
  }, [rows, query, confidence]);

  return (
    <RvuGate>
      {() => (
        <div className="space-y-4">
          <section className="rounded-3xl border border-violet-300/30 bg-gradient-to-r from-violet-500/10 via-indigo-500/10 to-transparent p-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">AI Coding Queue</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Open suggestions only (Needs Review / Ready). Rules use this month&apos;s call + care minutes and
              billing history — not only today&apos;s encounters. Approve writes CPT to today&apos;s encounter billing.
            </p>
          </section>

          {/* Analyze encounter (Claude) — hidden until live QA
          <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
            ...
          </section>
          */}
          <div className="rounded-3xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="relative z-10 flex flex-col gap-3 border-b border-gray-200 bg-gray-50/60 px-4 py-4 dark:border-gray-800 dark:bg-gray-900/30 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Queue</p>
                <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                  One open suggestion per patient. Approve or dismiss to surface the next CPT. Audit trail keeps
                  history.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {/* Refresh suggestions — hidden until live QA
                <button
                  type="button"
                  disabled={refreshing}
                  onClick={refreshSuggestions}
                  className="h-10 shrink-0 rounded-xl border border-brand-300 bg-brand-500/10 px-4 text-sm font-semibold text-brand-700 hover:bg-brand-500/20 disabled:opacity-50 dark:text-brand-300"
                >
                  {refreshing ? "Refreshing…" : "Refresh suggestions"}
                </button>
                */}
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">⌕</span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search patient / CPT..."
                    className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 sm:w-[220px]"
                  />
                </div>
                <div className="relative" ref={confidenceRef}>
                  <button
                    type="button"
                    onClick={() => setConfidenceOpen((v) => !v)}
                    className="flex h-10 w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90 dark:focus:border-brand-800 sm:w-[170px]"
                    aria-haspopup="listbox"
                    aria-expanded={confidenceOpen}
                  >
                    <span className="truncate">{confidence === "All" ? "All confidence" : confidence}</span>
                    <span className={`text-gray-400 transition-transform ${confidenceOpen ? "rotate-180" : ""}`}>▾</span>
                  </button>
                  {confidenceOpen && (
                    <div
                      role="listbox"
                      className="absolute right-0 top-11 z-[100] w-[220px] overflow-hidden rounded-2xl border border-white/10 bg-gray-950/95 shadow-theme-xl backdrop-blur"
                    >
                      <FilterOption
                        active={confidence === "All"}
                        label="All confidence"
                        dot="bg-white/30"
                        onSelect={() => {
                          setConfidence("All");
                          setConfidenceOpen(false);
                        }}
                      />
                      <FilterOption
                        active={confidence === "HIGH"}
                        label="High"
                        dot="bg-emerald-500"
                        onSelect={() => {
                          setConfidence("HIGH");
                          setConfidenceOpen(false);
                        }}
                      />
                      <FilterOption
                        active={confidence === "MEDIUM"}
                        label="Medium"
                        dot="bg-amber-500"
                        onSelect={() => {
                          setConfidence("MEDIUM");
                          setConfidenceOpen(false);
                        }}
                      />
                      <FilterOption
                        active={confidence === "LOW"}
                        label="Low"
                        dot="bg-red-500"
                        onSelect={() => {
                          setConfidence("LOW");
                          setConfidenceOpen(false);
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {loading ? (
              <div className="px-4 py-8 text-sm text-gray-600 dark:text-gray-400">Loading coding queue…</div>
            ) : loadError ? (
              <div className="px-4 py-8 text-sm text-red-600 dark:text-red-300">{loadError}</div>
            ) : null}

            {/* Only the table scrolls (both directions) */}
            <div className="max-h-[460px] w-full max-w-full overflow-auto rounded-b-3xl">
              <table className="w-full min-w-[980px]">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80 dark:border-gray-700 dark:bg-gray-900/40">
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Patient</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Suggested CPT</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Confidence</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Reason</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Missing / Gap</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Status</th>
                    <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr
                      key={String(r.id)}
                      className="border-b border-gray-100 transition-colors hover:bg-gray-50/70 dark:border-gray-800 dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl border border-white/10 bg-gradient-to-br from-violet-500/20 to-indigo-500/10 shadow-theme-xs" />
                          <div className="min-w-0">
                            <p className="truncate whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">
                              {r.patient} <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{r.patientId}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">{r.suggestedCpt}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${confidenceBadge(r.confidence)}`}>
                          {r.confidence}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700 dark:text-gray-300">
                        <div className="max-w-[360px] truncate">{r.reason}</div>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700 dark:text-gray-300">
                        <div className="max-w-[320px] truncate">{r.missing}</div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${statusBadge(r.status)}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <QueueRowActionsMenu
                          row={r}
                          isOpen={openMenuId === r.id}
                          onToggle={() => setOpenMenuId((id) => (id === r.id ? null : r.id))}
                          onClose={() => setOpenMenuId(null)}
                          busy={busyId === r.id}
                          onApprove={() => act(r, "approve")}
                          onReview={() => act(r, "review")}
                          onDismiss={() => act(r, "dismiss")}
                        />
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
                        No items matched your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-gray-200 bg-gray-50/60 px-4 py-3 text-xs text-gray-600 dark:border-gray-800 dark:bg-gray-900/30 dark:text-gray-400">
              Compliance: suggestions are advisory only. Billing is never submitted automatically.
            </div>
          </div>
        </div>
      )}
    </RvuGate>
  );
}

function QueueRowActionsMenu({
  row,
  isOpen,
  onToggle,
  onClose,
  busy,
  onApprove,
  onReview,
  onDismiss,
}: {
  row: QueueRow;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  busy: boolean;
  onApprove: () => void;
  onReview: () => void;
  onDismiss: () => void;
}) {
  const menuItemClass =
    "flex w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="relative inline-block text-left" data-queue-actions>
      <button
        type="button"
        aria-label={`Actions for ${row.patient}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        disabled={busy}
        onClick={onToggle}
        className="dropdown-toggle inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 hover:text-gray-800 disabled:opacity-50 dark:border-gray-700 dark:bg-white/[0.03] dark:text-gray-400 dark:hover:bg-white/[0.06] dark:hover:text-gray-200"
      >
        <MoreDotIcon className="h-5 w-5" />
      </button>
      <Dropdown isOpen={isOpen} onClose={onClose} className="min-w-[176px] overflow-hidden p-1.5 dark:border-gray-700 dark:bg-gray-900">
        <DropdownItem
          onItemClick={onClose}
          onClick={() => {
            if (!busy) onApprove();
          }}
          className={`${menuItemClass} text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/15${busy ? " pointer-events-none opacity-40" : ""}`}
        >
          Approve
        </DropdownItem>
        {/* Claude row action — disabled until live QA
        <DropdownItem ...>Claude</DropdownItem>
        */}
        <DropdownItem
          onItemClick={onClose}
          onClick={() => {
            if (!busy) onReview();
          }}
          className={`${menuItemClass} text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-white/5${busy ? " pointer-events-none opacity-40" : ""}`}
        >
          Review Chart
        </DropdownItem>
        <DropdownItem
          onItemClick={onClose}
          onClick={() => {
            if (!busy) onDismiss();
          }}
          className={`${menuItemClass} text-red-700 hover:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/15${busy ? " pointer-events-none opacity-40" : ""}`}
        >
          Dismiss
        </DropdownItem>
      </Dropdown>
    </div>
  );
}

function confidenceBadge(c: Confidence) {
  if (c === "HIGH") return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300";
  if (c === "MEDIUM") return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300";
  return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300";
}

function statusBadge(s: QueueRow["status"]) {
  if (s === "Approved") return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300";
  if (s === "Dismissed") return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-200";
  if (s === "Ready") return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300";
  if (s === "Blocked") return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300";
  return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300";
}

function escapeHtml(input: string) {
  return String(input || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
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

