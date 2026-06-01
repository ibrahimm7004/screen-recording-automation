export type RvuSessionUser = {
  uid?: number;
  username?: string;
  site_id?: string;
  facility_id?: number | null;
  facility_name?: string;
};

export function getRvuSessionUser(): RvuSessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem("rvu_user");
    if (!raw) return null;
    return JSON.parse(raw) as RvuSessionUser;
  } catch {
    return null;
  }
}

export function getRvuActor(): string {
  const u = getRvuSessionUser();
  return u?.username || "unknown-user";
}

export function getRvuUid(): number {
  const u = getRvuSessionUser();
  return typeof u?.uid === "number" ? u.uid : 0;
}
