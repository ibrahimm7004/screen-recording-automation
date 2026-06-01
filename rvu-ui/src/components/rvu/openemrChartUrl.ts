import { getRvuSessionUser } from "./rvuSession";

/** OpenEMR web root (no trailing slash). */
export function getOpenEmrBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_OPENEMR_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");
}

/**
 * Multisite OpenEMR requires ?site= on deep links when the browser has no EMR session yet.
 * Handoff stores site_id from the launcher; production may set NEXT_PUBLIC_OPENEMR_SITE_ID.
 */
export function getOpenEmrSiteId(): string {
  const fromSession = getRvuSessionUser()?.site_id?.trim();
  if (fromSession) return fromSession;
  const fromEnv = (process.env.NEXT_PUBLIC_OPENEMR_SITE_ID || "default").trim();
  return fromEnv || "default";
}

/** Patient chart (demographics dashboard) in OpenEMR. */
export function openEmrPatientChartUrl(
  patientId: number,
  options?: { encounterId?: number }
): string {
  const base = getOpenEmrBaseUrl();
  if (patientId <= 0) return base;
  const site = encodeURIComponent(getOpenEmrSiteId());
  const pid = encodeURIComponent(String(patientId));
  let url = `${base}/interface/patient_file/summary/demographics.php?site=${site}&set_pid=${pid}`;
  const enc = options?.encounterId;
  if (enc && enc > 0) {
    url += `&set_encounterid=${encodeURIComponent(String(enc))}`;
  }
  return url;
}
