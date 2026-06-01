"use client";

import RvuGate from "@/components/rvu/RvuGate";
import { useMemo } from "react";

export default function ProfilePage() {
  return (
    <RvuGate>
      {(identity) => (
        <div className="space-y-5">
          <section className="rounded-3xl border border-brand-300/30 bg-gradient-to-r from-brand-500/10 via-violet-500/10 to-transparent p-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">User Profile & Access Context</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Secure session context received from OpenEMR handoff.
            </p>
          </section>

          <IdentityHero
            username={identity.username || "-"}
            uid={identity.uid ?? 0}
            siteId={identity.site_id || "-"}
            facility={identity.facility_name || "-"}
          />

          <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <KpiCard label="Role" value="NP / Manager" detail="User role" tone="brand" />
            <KpiCard label="Access Scope" value="Clinic" detail="Facility-bound context" tone="cyan" />
            <KpiCard label="Audit Log" value="Active" detail="All NP actions logged at /audit" tone="emerald" />
            <KpiCard label="Billing Mode" value="NP-approved" detail="Approve writes CPT to OpenEMR billing" tone="amber" />
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Preferences</h3>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                Header alerts and extra profile widgets are intentionally removed to keep the topbar clean. Alerts live in the dedicated
                <span className="font-semibold text-gray-700 dark:text-gray-200"> Alerts</span> tab.
              </p>
              <div className="mt-5 space-y-3 text-sm">
                <PrefRow label="Theme" value="Dark (default)" />
                <PrefRow label="Notifications" value="Routed via Alerts tab" />
                <PrefRow label="SSO" value="OpenEMR handoff token" />
              </div>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Security & Compliance</h3>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                This dashboard is designed for visibility and workflow support. It does not auto-bill; NP approval is required for any
                coding action.
              </p>
              <div className="mt-5 space-y-3">
                <CheckLine text="No auto-submission of billing codes" />
                <CheckLine text="Every suggestion must be reviewed & approved" />
                <CheckLine text="Full audit trail: approve, review, and dismiss actions are logged" />
              </div>
            </div>
          </div>
        </div>
      )}
    </RvuGate>
  );
}

function IdentityHero({
  username,
  uid,
  siteId,
  facility,
}: {
  username: string;
  uid: number;
  siteId: string;
  facility: string;
}) {
  const initials = useMemo(() => {
    const parts = username.split(/\s+/).filter(Boolean);
    const a = parts[0]?.[0] || "U";
    const b = parts[1]?.[0] || "";
    return (a + b).toUpperCase();
  }, [username]);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-gray-900 via-brand-900 to-gray-900 p-6 shadow-theme-xl">
      <div className="absolute -right-12 -top-10 h-40 w-40 rounded-full bg-violet-400/20 blur-3xl" />
      <div className="absolute -bottom-12 left-12 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="relative flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-lg font-semibold text-white">
            {initials}
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-brand-200">OpenEMR Verified Context</p>
            <h1 className="mt-1 text-xl font-semibold text-white">{username}</h1>
            <p className="mt-1 text-sm text-white/70">
              UID <span className="font-semibold text-white/90">{uid}</span> • Site{" "}
              <span className="font-semibold text-white/90">{siteId}</span> • Facility{" "}
              <span className="font-semibold text-white/90">{facility}</span>
            </p>
          </div>
        </div>
        <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
          <p className="text-xs uppercase tracking-wider text-brand-100">Session</p>
          <p className="mt-1 text-sm font-medium text-white">Persisted in browser sessionStorage</p>
        </div>
      </div>
    </section>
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
  tone: "brand" | "cyan" | "emerald" | "amber";
}) {
  const toneClass =
    tone === "emerald"
      ? "border-emerald-200/30 from-emerald-500/10"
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

function PrefRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
      <span className="text-gray-600 dark:text-gray-400">{label}</span>
      <span className="font-medium text-gray-900 dark:text-white">{value}</span>
    </div>
  );
}

function CheckLine({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
        ✓
      </span>
      <p className="text-sm text-gray-700 dark:text-gray-300">{text}</p>
    </div>
  );
}

