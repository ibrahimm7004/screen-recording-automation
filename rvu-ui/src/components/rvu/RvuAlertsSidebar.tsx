"use client";

export type AlertRow = {
  id: string;
  priority: string;
  source: string;
  item: string;
  detail: string;
};

export default function RvuAlertsSidebar({
  rows,
  className = "",
}: {
  rows: AlertRow[];
  className?: string;
}) {
  return (
    <div
      className={`flex min-h-0 w-full flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03] ${className}`}
    >
      <div className="shrink-0 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
        <p className="text-sm font-semibold text-gray-900 dark:text-white">Live Alerts</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">Compliance & ops signals</p>
      </div>
      <div
        className="min-h-0 flex-1 space-y-2 overflow-y-auto overflow-x-hidden overscroll-contain p-3 custom-scrollbar"
        role="list"
        aria-label="Live alerts"
      >
        {rows.length === 0 ? (
          <p className="py-4 text-center text-xs text-gray-500">No active alerts.</p>
        ) : (
          rows.map((a) => (
            <div
              key={a.id}
              role="listitem"
              className="rounded-xl border border-gray-100 bg-gray-50/80 p-3 dark:border-gray-800 dark:bg-gray-900/30"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className={`text-[10px] font-bold uppercase ${priorityClass(a.priority)}`}>
                  {a.priority}
                </span>
                <span className="text-[10px] text-gray-500">{a.source}</span>
              </div>
              <p className="text-xs font-semibold text-gray-900 dark:text-white">{a.item}</p>
              <p className="mt-1 text-[11px] leading-snug text-gray-600 dark:text-gray-400">{a.detail}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function priorityClass(p: string) {
  if (p === "High") return "text-red-600";
  if (p === "Medium") return "text-amber-600";
  return "text-cyan-600";
}
