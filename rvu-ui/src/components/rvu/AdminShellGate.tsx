"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
type GateState = "checking" | "ready" | "missing";

function getGateState(): GateState {
  if (typeof window === "undefined") return "checking";
  const raw = sessionStorage.getItem("rvu_user");
  if (!raw) return "missing";
  try {
    const u = JSON.parse(raw) as { facility_id?: number | null };
    if (!Number(u?.facility_id || 0)) return "missing";
    return "ready";
  } catch {
    return "missing";
  }
}

export default function AdminShellGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  // IMPORTANT: avoid hydration mismatch by rendering the same shell on the
  // server and on the first client render, then deciding in an effect.
  const [gate, setGate] = useState<GateState>("checking");

  useEffect(() => {
    // Re-check on navigation (covers tab clicks and manual URL entry).
    setGate(getGateState());
  }, [pathname]);

  useEffect(() => {
    if (gate === "missing") {
      // Important: do not render admin shell at all for missing session.
      router.replace(`/handoff?reason=missing&returnTo=${encodeURIComponent(pathname)}`);
    }
  }, [gate, router, pathname]);

  if (gate !== "ready") {
    // Avoid sidebar/header flash before redirect completes.
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-brand-500 dark:border-gray-700" />
      </div>
    );
  }

  return <>{children}</>;
}

