"use client";

import { applyLightTheme } from "@/lib/theme";
import { useEffect, useState } from "react";

export type VerifyResponse = {
  ok: boolean;
  uid?: number;
  username?: string;
  site_id?: string;
  facility_id?: number | null;
  facility_name?: string;
  detail?: string;
};

import { getRvuApiBase } from "./rvuApi";

type SessionRecord = {
  uid?: number;
  username?: string;
  site_id?: string;
  facility_id?: number | null;
  facility_name?: string;
  verified_at?: string;
};

export function useRvuIdentity() {
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [error, setError] = useState<string>("");
  const [identity, setIdentity] = useState<VerifyResponse | null>(null);
  const [reason, setReason] = useState<"missing" | "verify_failed" | "">("");

  useEffect(() => {
    async function run() {
      const search =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search)
          : new URLSearchParams();
      const oe_handoff = search.get("oe_handoff") || "";
      const oe_sig = search.get("oe_sig") || "";

      // If already verified once, use session identity for all tabs/pages.
      const existing = sessionStorage.getItem("rvu_user");
      if (existing && !oe_handoff && !oe_sig) {
        try {
          const parsed = JSON.parse(existing) as SessionRecord;
          setIdentity({
            ok: true,
            uid: parsed.uid,
            username: parsed.username,
            site_id: parsed.site_id,
            facility_id: parsed.facility_id,
            facility_name: parsed.facility_name,
          });
          setReason("");
          setState("ready");
          return;
        } catch {
          // fall through to handoff flow
        }
      }

      if (!oe_handoff || !oe_sig) {
        setReason("missing");
        setError("Missing OpenEMR handoff. Please open from OpenEMR sidebar: “Go to RVU Dashboard”.");
        setState("error");
        return;
      }

      try {
        const res = await fetch(`${getRvuApiBase()}/api/rvu/verify-handoff`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ oe_handoff, oe_sig }),
        });
        let json: VerifyResponse = { ok: false };
        try {
          json = (await res.json()) as VerifyResponse;
        } catch {
          // ignore parse issue
        }
        if (!res.ok || !json.ok) {
          setReason("verify_failed");
          setError(json.detail || `Verification failed (${res.status})`);
          setState("error");
          return;
        }

        const now = new Date();
        sessionStorage.setItem(
          "rvu_user",
          JSON.stringify({
            uid: json.uid,
            username: json.username,
            site_id: json.site_id,
            facility_id: json.facility_id,
            facility_name: json.facility_name,
            verified_at: now.toISOString(),
          })
        );
        applyLightTheme();
        setIdentity(json);
        setReason("");
        setState("ready");
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to fetch";
        setReason("verify_failed");
        setError(msg);
        setState("error");
      }
    }

    run();
  }, []);

  return { state, error, identity, reason };
}

