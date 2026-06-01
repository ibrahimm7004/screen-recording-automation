"use client";

import dynamic from "next/dynamic";
import type { ApexOptions } from "apexcharts";
import { useTheme } from "@/context/ThemeContext";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

export default function RvuUtilizationDonut({
  green,
  amber,
  red,
}: {
  green: number;
  amber: number;
  red: number;
}) {
  const { theme } = useTheme();
  const series = [green, amber, red];
  const top = Math.max(green, amber, red);

  const options: ApexOptions = {
    chart: {
      type: "donut",
      toolbar: { show: false },
      foreColor: theme === "dark" ? "#98A2B3" : "#667085",
    },
    labels: ["On target", "Watch", "Idle risk"],
    colors: ["#10B981", "#F59E0B", "#EF4444"],
    legend: { show: false },
    stroke: { width: 0 },
    dataLabels: { enabled: false },
    tooltip: { theme: theme === "dark" ? "dark" : "light" },
    plotOptions: {
      pie: {
        donut: {
          size: "72%",
          // We render center text ourselves (overlay) to avoid label overlap
          labels: { show: false },
        },
      },
    },
  };

  return (
    <div className="w-full">
      <div className="relative h-[300px] w-full">
        <ReactApexChart key={theme} options={options} series={series} type="donut" height={300} />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-[34px] font-extrabold leading-none text-gray-900 dark:text-white">{Math.round(top)}%</div>
            <div className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">Utilization</div>
          </div>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3 text-xs">
        <LegendDot label="Green" value={`${green}%`} color="bg-emerald-500" />
        <LegendDot label="Amber" value={`${amber}%`} color="bg-amber-500" />
        <LegendDot label="Red" value={`${red}%`} color="bg-red-500" />
      </div>
    </div>
  );
}

function LegendDot({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
        <span className="text-gray-600 dark:text-white/80">{label}</span>
      </div>
      <span className="font-semibold text-gray-900 dark:text-white">{value}</span>
    </div>
  );
}

