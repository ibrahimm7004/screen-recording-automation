/** Nine PDF core CPT codes — always shown in breakdown (gap rules apply). */
export const PDF_CORE_CPTS = [
  { cpt: "99457", label: "RPM first 20 min" },
  { cpt: "99458", label: "RPM addl 20 min" },
  { cpt: "99490", label: "CCM 20 min" },
  { cpt: "99439", label: "CCM addl 20 min" },
  { cpt: "G0438", label: "AWV initial" },
  { cpt: "G0439", label: "AWV subsequent" },
  { cpt: "99213", label: "E/M low" },
  { cpt: "99214", label: "E/M moderate" },
  { cpt: "99215", label: "E/M high" },
] as const;

export type CptBreakdownRow = {
  cpt: string;
  label: string;
  count: number;
  gap: boolean;
  eligible?: number;
  is_pdf_core?: boolean;
};

type ApiCptBreakdown = Partial<CptBreakdownRow> & { cpt?: string; label?: string; count?: number; gap?: boolean };

/** Prefer API `cpt_breakdown`; fall back to legacy merge for older API builds. */
export function resolveCptBreakdownRows(
  cptBreakdown: ApiCptBreakdown[] | undefined,
  cptTop: { cpt: string; count: number }[] | undefined,
  cptEligible: Record<string, number> | undefined
): CptBreakdownRow[] {
  if (Array.isArray(cptBreakdown) && cptBreakdown.length > 0) {
    return cptBreakdown
      .filter((r) => r?.cpt)
      .map((r) => ({
        cpt: String(r.cpt).toUpperCase(),
        label: String(r.label || r.cpt),
        count: Number(r.count) || 0,
        gap: Boolean(r.gap),
        eligible: Number(r.eligible) || 0,
        is_pdf_core: r.is_pdf_core !== false && PDF_CORE_CPTS.some((p) => p.cpt === String(r.cpt).toUpperCase()),
      }));
  }

  const map = new Map<string, number>();
  for (const r of cptTop || []) {
    if (!r?.cpt) continue;
    map.set(String(r.cpt).toUpperCase(), Number(r.count) || 0);
  }
  const eligible = cptEligible || {};
  const core = PDF_CORE_CPTS.map((c) => {
    const cnt = map.get(c.cpt.toUpperCase()) ?? 0;
    const elig = Number(eligible[c.cpt] ?? eligible[c.cpt.toUpperCase()] ?? 0);
    return {
      cpt: c.cpt,
      label: c.label,
      count: cnt,
      gap: cnt === 0 && elig > 0,
      eligible: elig,
      is_pdf_core: true,
    };
  });
  const seen = new Set<string>(PDF_CORE_CPTS.map((c) => c.cpt));
  const dynamic = [...map.entries()]
    .filter(([c, n]) => !seen.has(c) && n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([cpt, count]) => ({
      cpt,
      label: cpt,
      count,
      gap: false,
      eligible: 0,
      is_pdf_core: false,
    }));
  return [...core, ...dynamic];
}
