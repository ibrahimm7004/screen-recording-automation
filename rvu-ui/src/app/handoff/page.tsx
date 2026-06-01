"use client";

import { useRvuIdentity } from "@/components/rvu/useRvuIdentity";
import { applyLightTheme } from "@/lib/theme";
import type { ReactNode } from "react";
import { useEffect } from "react";

const logoUrl = "/images/logo/openemr-logo-light.svg";

export default function HandoffPage() {
  const { state, error, reason } = useRvuIdentity();

  const urlReason =
    typeof window !== "undefined"
      ? (new URLSearchParams(window.location.search).get("reason") || "")
      : "";
  const returnTo =
    typeof window !== "undefined"
      ? (new URLSearchParams(window.location.search).get("returnTo") || "")
      : "";

  useEffect(() => {
    applyLightTheme();
  }, []);

  useEffect(() => {
    if (state !== "ready") return;
    const dest =
      returnTo && returnTo.startsWith("/") && !returnTo.startsWith("/handoff")
        ? returnTo
        : "/";
    window.location.replace(dest);
  }, [state, returnTo]);

  if (state === "ready") {
    return (
      <HandoffShell>
        <Card>
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-brand-500" />
            <p className="text-lg font-medium text-gray-900">Opening dashboard</p>
            <p className="text-sm text-gray-500">Applying your clinic session...</p>
          </div>
        </Card>
      </HandoffShell>
    );
  }

  if (state === "error") {
    const isMissing = (reason || urlReason) === "missing";
    return (
      <HandoffShell>
        <Card>
          <div className="mx-auto mb-8 flex justify-center">
            <img src={logoUrl} alt="OpenEMR" className="h-11 w-auto object-contain" />
          </div>
          <h1 className="text-center text-2xl font-semibold tracking-tight text-red-600">
            {isMissing ? "Session Required" : "Sign-in Failed"}
          </h1>
          <p className="mt-3 text-center text-sm leading-relaxed text-gray-600">{error}</p>
          <p className="mt-6 text-center text-xs text-gray-500">
            Go back to OpenEMR and click <span className="font-medium text-gray-700">Go to RVU Dashboard</span> again
            {returnTo ? (
              <>
                {" "}
                to reopen <code className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-800">{returnTo}</code>
              </>
            ) : null}
            . If this keeps happening, verify{" "}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-800">RVU_DASHBOARD_HANDOFF_SECRET</code> matches
            on OpenEMR and the Python API.
          </p>
        </Card>
      </HandoffShell>
    );
  }

  return (
    <HandoffShell>
      <Card>
        <div className="mx-auto mb-8 flex justify-center">
          <img src={logoUrl} alt="OpenEMR" className="h-11 w-auto object-contain" />
        </div>
        <h1 className="text-center text-2xl font-semibold tracking-tight text-gray-900">Signing you in</h1>
        <p className="mt-2 text-center text-sm text-gray-500">Verifying OpenEMR handoff token...</p>
        <div className="mt-10 flex justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-2 border-gray-200 border-t-brand-500" />
        </div>
        <p className="mt-10 text-center text-xs text-gray-400">
          Secure handoff · Session is not stored in the URL after verification.
        </p>
      </Card>
    </HandoffShell>
  );
}

function HandoffShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-16">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-[20%] top-[-10%] h-[420px] w-[420px] rounded-full bg-brand-100/60 blur-[100px]" />
        <div className="absolute -right-[15%] bottom-[-20%] h-[480px] w-[480px] rounded-full bg-cyan-100/50 blur-[110px]" />
      </div>
      <div className="relative z-[1] w-full max-w-md">{children}</div>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white px-8 py-10 shadow-theme-lg">
      {children}
    </div>
  );
}
