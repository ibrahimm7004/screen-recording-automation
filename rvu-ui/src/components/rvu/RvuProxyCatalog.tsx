"use client";

import { useState } from "react";

export type ProxyCatalogRow = {
  cpt: string;
  description: string;
  proxy_wrvu: number;
  est_revenue_unit?: number;
  avg_fee_today?: number;
  is_pdf_core?: boolean;
};

export default function RvuProxyCatalog({
  rows,
  conversionFactor,
  defaultOpen = false,
}: {
  rows: ProxyCatalogRow[];
  conversionFactor?: number;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const cf = Number(conversionFactor || 34.5);

  if (!rows.length) return null;

  return (
    <div className="mt-3 border-t border-gray-100 pt-3 dark:border-gray-800">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-1 py-1 text-left text-xs text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-white/[0.03]"
      >
        <span>
          <span className="font-semibold text-gray-800 dark:text-gray-200">wRVU reference</span>
          <span className="ml-2 text-gray-500">
            ({rows.length} codes · CF ${cf.toFixed(2)})
          </span>
        </span>
        <span className="shrink-0 text-gray-400">{open ? "Hide ▲" : "Show ▼"}</span>
      </button>
      {open ? (
        <div className="mt-2 overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800">
          <div className="max-h-56 overflow-auto">
            <table className="w-full min-w-[520px] text-xs">
              <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900/90">
                <tr className="text-left uppercase text-gray-500">
                  <th className="px-3 py-2">CPT</th>
                  <th className="px-3 py-2">wRVU</th>
                  <th className="px-3 py-2">Est $</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.cpt} className="border-t border-gray-50 dark:border-gray-800/80">
                    <td className="px-3 py-1.5">
                      <span className="font-semibold text-gray-900 dark:text-white">{r.cpt}</span>
                      <span className="ml-1.5 text-gray-500">{r.description}</span>
                    </td>
                    <td className="px-3 py-1.5 text-cyan-700 dark:text-cyan-300">{Number(r.proxy_wrvu).toFixed(2)}</td>
                    <td className="px-3 py-1.5 text-gray-700 dark:text-gray-300">
                      {formatUsd(r.est_revenue_unit ?? Number(r.proxy_wrvu) * cf)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function formatUsd(v: number) {
  const n = Number.isFinite(v) ? v : 0;
  if (n <= 0) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}
