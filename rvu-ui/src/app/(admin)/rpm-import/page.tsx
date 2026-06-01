"use client";

import RvuGate from "@/components/rvu/RvuGate";
import { openEmrPatientChartUrl } from "@/components/rvu/openemrChartUrl";
import { fetchRvuJson, getRvuApiBase, rvuScopedUrl } from "@/components/rvu/rvuApi";
import { getRvuSessionUser, getRvuUid } from "@/components/rvu/rvuSession";
import { toastError, toastSuccess } from "@/components/rvu/toast";
import { useCallback, useEffect, useMemo, useState } from "react";

type ImportProvider = { provider_id: number; provider_name: string };
type ImportPatient = { patient_id: number; patient_name: string };
type ImportEncounter = { encounter_id: number; provider_id: number; label: string };

type SetupResponse = {
  ok?: boolean;
  provider_id?: number;
  providers?: ImportProvider[];
  patients?: ImportPatient[];
  patients_mode?: "today_encounters" | "clinic_fallback";
  detail?: string;
};

type EncountersResponse = {
  ok?: boolean;
  encounters?: ImportEncounter[];
  has_encounters_today?: boolean;
  detail?: string;
};

type RpmDayStatus = {
  ok?: boolean;
  exists?: boolean;
  reading_date?: string;
  detail?: string;
};

function todayIsoLocal(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function RpmImportPage() {
  const sessionUid = getRvuUid();
  const todayIso = useMemo(() => todayIsoLocal(), []);
  const monthBounds = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const mm = String(m).padStart(2, "0");
    const lastDay = new Date(y, m, 0).getDate();
    return {
      min: `${y}-${mm}-01`,
      max: `${y}-${mm}-${String(lastDay).padStart(2, "0")}`,
    };
  }, []);

  const [providerLabel, setProviderLabel] = useState("");
  const [patients, setPatients] = useState<ImportPatient[]>([]);
  const [patientsMode, setPatientsMode] = useState<"today_encounters" | "clinic_fallback">("today_encounters");
  const [encounters, setEncounters] = useState<ImportEncounter[]>([]);

  const providerId = sessionUid > 0 ? String(sessionUid) : "";
  const [patientId, setPatientId] = useState("");
  const [encounterId, setEncounterId] = useState("");

  const [readingDate, setReadingDate] = useState(() => todayIsoLocal());
  const [source, setSource] = useState("manual");
  const [careMinutes, setCareMinutes] = useState("20");
  const [rpmDayExists, setRpmDayExists] = useState(false);
  const [rpmJustSavedKey, setRpmJustSavedKey] = useState<string | null>(null);
  const [loadingRpmDay, setLoadingRpmDay] = useState(false);

  const [loadingSetup, setLoadingSetup] = useState(true);
  const [loadingEncounters, setLoadingEncounters] = useState(false);
  const [busy, setBusy] = useState(false);

  const selectedPatient = useMemo(
    () => patients.find((p) => String(p.patient_id) === patientId),
    [patients, patientId]
  );
  const selectedEncounter = useMemo(
    () => encounters.find((e) => String(e.encounter_id) === encounterId),
    [encounters, encounterId]
  );

  const rpmStatusKey =
    patientId && readingDate ? `${patientId}:${readingDate}` : "";
  const rpmJustSaved = Boolean(rpmStatusKey && rpmJustSavedKey === rpmStatusKey && rpmDayExists);
  const rpmExistsBeforeImport = Boolean(rpmDayExists && !rpmJustSaved);

  const loadSetup = useCallback(async () => {
    if (sessionUid <= 0) {
      setPatients([]);
      setLoadingSetup(false);
      return;
    }
    setLoadingSetup(true);
    try {
      const q = `?provider_id=${encodeURIComponent(String(sessionUid))}`;
      const { res, data: json } = await fetchRvuJson<SetupResponse>(
        `/api/rvu/import/setup${q}`,
        getRvuSessionUser()
      );
      if (!res.ok || !json.ok) throw new Error(json.detail || "Failed to load patients");
      const provs = json.providers ?? [];
      const me = provs.find((p) => p.provider_id === sessionUid);
      const user = getRvuSessionUser();
      setProviderLabel(
        me?.provider_name?.trim() || user?.username?.trim() || `Provider ${sessionUid}`
      );
      setPatients(json.patients ?? []);
      setPatientsMode(json.patients_mode === "clinic_fallback" ? "clinic_fallback" : "today_encounters");
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Failed to load clinic data");
      setPatients([]);
    } finally {
      setLoadingSetup(false);
    }
  }, [sessionUid]);

  const loadEncounters = useCallback(async (pid: string, prov: string) => {
    if (!pid) {
      setEncounters([]);
      return;
    }
    setLoadingEncounters(true);
    try {
      const params = new URLSearchParams({ patient_id: pid });
      if (prov) params.set("provider_id", prov);
      const { res, data: json } = await fetchRvuJson<EncountersResponse>(
        `/api/rvu/import/encounters?${params}`,
        getRvuSessionUser()
      );
      if (!res.ok || !json.ok) throw new Error(json.detail || "Failed to load encounters");
      const list = json.encounters ?? [];
      setEncounters(list);
      if (list.length === 1) setEncounterId(String(list[0].encounter_id));
      else setEncounterId("");
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Failed to load encounters");
      setEncounters([]);
      setEncounterId("");
    } finally {
      setLoadingEncounters(false);
    }
  }, []);

  useEffect(() => {
    loadSetup();
  }, [loadSetup]);

  useEffect(() => {
    if (!patientId) {
      setEncounters([]);
      setEncounterId("");
      setRpmDayExists(false);
      setRpmJustSavedKey(null);
      return;
    }
    setRpmJustSavedKey(null);
    loadEncounters(patientId, providerId);
  }, [patientId, providerId, loadEncounters]);

  useEffect(() => {
    if (!patientId) {
      setRpmDayExists(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingRpmDay(true);
      try {
        const params = new URLSearchParams({
          patient_id: patientId,
          reading_date: readingDate,
        });
        const { res, data: json } = await fetchRvuJson<RpmDayStatus>(
          `/api/rvu/import/rpm-day?${params}`,
          getRvuSessionUser()
        );
        if (!cancelled && res.ok && json.ok) setRpmDayExists(!!json.exists);
      } catch {
        if (!cancelled) setRpmDayExists(false);
      } finally {
        if (!cancelled) setLoadingRpmDay(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [patientId, readingDate]);

  function requireEncounter(): { pid: number; eid: number; prov: number } | null {
    const pid = Number(patientId);
    const eid = Number(encounterId);
    const prov = Number(providerId);
    if (!pid || pid <= 0) {
      toastError("Select a patient");
      return null;
    }
    if (!eid || eid <= 0) {
      toastError("Select today's encounter for this patient");
      return null;
    }
    if (!prov || prov <= 0) {
      toastError("Open this page from OpenEMR handoff (provider login required)");
      return null;
    }
    return { pid, eid, prov };
  }

  async function importSingle() {
    const ctx = requireEncounter();
    if (!ctx) return;
    if (rpmExistsBeforeImport) {
      toastError(
        `${readingDate} already recorded for this patient. Pick another date in this month or another patient.`
      );
      return;
    }
    if (rpmJustSaved) return;
    setBusy(true);
    try {
      const res = await fetch(rvuScopedUrl("/api/rvu/rpm/readings", getRvuSessionUser()), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: ctx.pid,
          encounter_id: ctx.eid,
          provider_id: ctx.prov,
          reading_date: readingDate,
          source,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        inserted?: number;
        skipped_duplicate?: number;
        detail?: string;
      };
      if (!res.ok || !json.ok) throw new Error(json.detail || "Import failed");
      if ((json.inserted ?? 0) < 1 || (json.skipped_duplicate ?? 0) > 0) {
        setRpmDayExists(true);
        toastError(
          `No new day added — ${selectedPatient?.patient_name ?? ctx.pid} already has a transmission on ${readingDate}.`
        );
        return;
      }
      setRpmDayExists(true);
      setRpmJustSavedKey(`${ctx.pid}:${readingDate}`);
      toastSuccess(
        `Imported transmission on ${readingDate} for ${selectedPatient?.patient_name ?? ctx.pid} (encounter ${ctx.eid})`
      );
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }

  async function importCareTime() {
    const ctx = requireEncounter();
    if (!ctx) return;
    const mins = Number(careMinutes);
    if (!mins || mins <= 0) {
      toastError("Enter care minutes (> 0)");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(rvuScopedUrl("/api/rvu/care-time", getRvuSessionUser()), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: ctx.pid,
          encounter_id: ctx.eid,
          provider_id: ctx.prov,
          log_date: todayIso,
          minutes: mins,
          source: "manual",
          activity_type: "documented_care",
        }),
      });
      const json = (await res.json()) as { ok?: boolean; inserted?: number; detail?: string };
      if (!res.ok || !json.ok) throw new Error(json.detail || "Care time import failed");
      toastSuccess(
        `Logged ${mins} minutes for ${selectedPatient?.patient_name ?? ctx.pid} (encounter ${ctx.eid})`
      );
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Care time import failed");
    } finally {
      setBusy(false);
    }
  }

  const chartUrl =
    Number(patientId) > 0
      ? openEmrPatientChartUrl(Number(patientId), {
          encounterId: Number(encounterId) > 0 ? Number(encounterId) : undefined,
        })
      : null;

  return (
    <RvuGate>
      {() => (
        <div className="space-y-5">
          <section className="rounded-3xl border border-cyan-300/30 bg-gradient-to-r from-cyan-500/10 via-brand-500/10 to-transparent p-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">RPM & Care Time Import</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Link device transmission days and documented care minutes to today&apos;s visit (encounter), not
              patient ID alone.
            </p>
          </section>

          <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Today&apos;s visit</h3>
            <p className="mt-1 text-xs text-gray-500">
              Patients and encounters for your clinic and logged-in provider
              {providerLabel ? ` (${providerLabel})` : ""}.
            </p>

            {sessionUid <= 0 && (
              <div className="mt-4 rounded-xl border border-rose-200/50 bg-rose-50/60 px-4 py-3 text-sm text-rose-900 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-100">
                Provider session missing. Launch RVU from OpenEMR so your user ID is passed in the handoff.
              </div>
            )}

            {patientsMode === "clinic_fallback" && (
              <div className="mt-4 rounded-xl border border-amber-200/60 bg-amber-50/80 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-100">
                No patients with encounters today for this provider. Showing clinic patients as fallback —
                create today&apos;s visit in OpenEMR before importing.
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <SelectField
                label="Patient"
                value={patientId}
                onChange={(v) => {
                  setPatientId(v);
                  setEncounterId("");
                }}
                disabled={loadingSetup || sessionUid <= 0}
                options={patients.map((p) => ({
                  value: String(p.patient_id),
                  label: p.patient_name || `Patient ${p.patient_id}`,
                }))}
                placeholder={
                  loadingSetup
                    ? "Loading…"
                    : patients.length
                      ? "Select patient"
                      : "No patients — open OpenEMR"
                }
              />
              {patientId ? (
                <SelectField
                  label="Encounter (today)"
                  value={encounterId}
                  onChange={setEncounterId}
                  disabled={loadingEncounters}
                  options={encounters.map((e) => ({
                    value: String(e.encounter_id),
                    label: e.label,
                  }))}
                  placeholder={
                    loadingEncounters
                      ? "Loading visits…"
                      : encounters.length
                        ? "Select encounter"
                        : "No visit today"
                  }
                />
              ) : (
                <div className="flex items-end">
                  <p className="pb-2 text-xs text-gray-500">Select a patient to choose today&apos;s encounter.</p>
                </div>
              )}
            </div>

            {patientId && !loadingEncounters && encounters.length === 0 && (
              <div className="mt-4 rounded-xl border border-rose-200/50 bg-rose-50/60 px-4 py-3 text-sm text-rose-900 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-100">
                No encounter today for this patient with the selected provider.{" "}
                {chartUrl ? (
                  <a
                    href={chartUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline"
                  >
                    Open chart in OpenEMR
                  </a>
                ) : null}{" "}
                and create or open today&apos;s visit, then refresh this page.
              </div>
            )}

            {selectedEncounter && (
              <p className="mt-3 text-xs text-gray-500">
                Selected: {selectedPatient?.patient_name} · {selectedEncounter.label}
              </p>
            )}
          </section>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">RPM transmission day</h3>
              <p className="mt-1 text-xs text-gray-500">One device transmission day tied to the encounter above.</p>
              <div className="mt-4 space-y-3">
                <Field
                  label="Reading date (this month)"
                  type="date"
                  value={readingDate}
                  onChange={(v) => {
                    setReadingDate(v);
                    setRpmJustSavedKey(null);
                  }}
                  min={monthBounds.min}
                  max={monthBounds.max}
                />
                <p className="text-xs text-gray-500">
                  16-day RPM counts distinct days per patient this month. After one date is saved, pick another date
                  to add the next day.
                </p>
                <Field label="Source" value={source} onChange={setSource} placeholder="manual / vendor" />
                {patientId && !loadingRpmDay && rpmJustSaved && (
                  <p className="rounded-lg border border-emerald-200/60 bg-emerald-50/90 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-100">
                    Saved — {readingDate} is recorded for {selectedPatient?.patient_name ?? `patient ${patientId}`}.
                    Change the date above to add another transmission day this month.
                  </p>
                )}
                {patientId && !loadingRpmDay && rpmExistsBeforeImport && (
                  <p className="rounded-lg border border-amber-200/60 bg-amber-50/90 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-100">
                    {selectedPatient?.patient_name ?? `Patient ${patientId}`} already has a transmission on{" "}
                    {readingDate}. Choose another date in {monthBounds.min.slice(0, 7)} or another patient.
                  </p>
                )}
                <button
                  type="button"
                  disabled={busy || !encounterId || rpmDayExists || loadingRpmDay}
                  onClick={importSingle}
                  className={`h-10 w-full rounded-xl text-sm font-semibold disabled:opacity-50 ${
                    rpmJustSaved
                      ? "cursor-default bg-emerald-600 text-white"
                      : "bg-brand-600 text-white hover:bg-brand-700"
                  }`}
                >
                  {busy
                    ? "Importing…"
                    : rpmJustSaved
                      ? `Saved · ${readingDate}`
                      : rpmExistsBeforeImport
                        ? `Already on ${readingDate}`
                        : "Import one day"}
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-violet-200/50 bg-violet-500/5 p-6 dark:border-violet-900/40">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Care time log</h3>
              <p className="mt-1 text-xs text-gray-500">
                Minutes for the same encounter; combined with call logs for 99457 / 99490.
              </p>
              <div className="mt-4 space-y-3">
                <Field label="Date (today only)" type="date" value={todayIso} onChange={() => {}} locked />
                <p className="text-xs text-gray-500">Care minutes count for today only; you can log multiple entries.</p>
                <Field label="Minutes" value={careMinutes} onChange={setCareMinutes} placeholder="20" />
                <button
                  type="button"
                  disabled={busy || !encounterId}
                  onClick={importCareTime}
                  className="h-10 w-full rounded-xl bg-violet-600 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                >
                  {busy ? "Saving…" : "Log care minutes"}
                </button>
              </div>
            </div>
          </div>

          <section className="rounded-2xl border border-gray-200 bg-gray-50/80 p-4 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-300">
            <p className="font-semibold text-gray-900 dark:text-white">Vendor auto-sync</p>
            <p className="mt-2">
              Point your RPM vendor at{" "}
              <code className="rounded bg-white px-1 text-xs dark:bg-gray-800">
                POST {getRvuApiBase()}/api/rvu/rpm/webhook
              </code>{" "}
              with patient_id, encounter_id, and reading_date when available.
            </p>
          </section>

          <section className="rounded-2xl border border-amber-200/50 bg-amber-50/50 p-4 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-100">
            <strong>After import:</strong> refresh Dashboard / Alerts, then Refresh suggestions on Coding Queue.
          </section>
        </div>
      )}
    </RvuGate>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="text-gray-600 dark:text-gray-400">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-gray-800 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      >
        <option value="">{placeholder ?? "Select…"}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  locked = false,
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  locked?: boolean;
  min?: string;
  max?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="text-gray-600 dark:text-gray-400">{label}</span>
      <input
        type={type}
        value={value}
        min={min}
        max={max}
        readOnly={locked}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`mt-1 h-10 w-full rounded-xl border border-gray-200 px-3 text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white ${
          locked ? "cursor-not-allowed bg-gray-100 dark:bg-gray-800/80" : ""
        }`}
      />
    </label>
  );
}
