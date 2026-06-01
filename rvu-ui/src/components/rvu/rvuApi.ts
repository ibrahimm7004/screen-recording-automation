/** RVU FastAPI base + clinic scope (facility_id from OpenEMR handoff). */

const ENV_API_BASE = (process.env.NEXT_PUBLIC_RVU_API_BASE || "").trim();

/**
 * API origin for fetch calls.
 * - Empty env → same origin as the UI (nginx proxies /api) — best for HTTPS.
 * - If the page is HTTPS but env still says http://same-host, upgrade to https (mixed-content fix).
 */
export function getRvuApiBase(): string {
  let base =
    ENV_API_BASE ||
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:5000");
  base = base.replace(/\/+$/, "");
  if (
    typeof window !== "undefined" &&
    window.location.protocol === "https:" &&
    base.startsWith("http://")
  ) {
    try {
      if (new URL(base).host === window.location.host) {
        base = `https://${base.slice(7)}`;
      }
    } catch {
      /* ignore */
    }
  }
  return base;
}

/** @deprecated Prefer getRvuApiBase() — may be wrong protocol after SSL migration */
export const RVU_API_BASE = ENV_API_BASE || "http://localhost:5000";

export type RvuIdentityLike = {
  facility_id?: number | null;
};

export function rvuFacilityId(identity?: RvuIdentityLike | null): number {
  return Number(identity?.facility_id || 0);
}

/** Append ?facility_id= for clinic-scoped metrics (required by API). */
export function rvuScopedUrl(path: string, identity?: RvuIdentityLike | null): string {
  const base = getRvuApiBase();
  const p = path.startsWith("/") ? path : `/${path}`;
  const fid = rvuFacilityId(identity);
  if (fid <= 0) {
    return `${base}${p}`;
  }
  const sep = p.includes("?") ? "&" : "?";
  return `${base}${p}${sep}facility_id=${fid}`;
}

export async function fetchRvuJson<T>(
  path: string,
  identity?: RvuIdentityLike | null,
  init?: RequestInit
): Promise<{ res: Response; data: T }> {
  const url = rvuScopedUrl(path, identity);
  const res = await fetch(url, init);
  const text = await res.text();
  try {
    return { res, data: (text ? JSON.parse(text) : {}) as T };
  } catch {
    const snippet = text.trim().slice(0, 160) || `HTTP ${res.status}`;
    throw new Error(res.ok ? `Invalid JSON: ${snippet}` : snippet);
  }
}
