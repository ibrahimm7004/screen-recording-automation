"use client";

import dynamic from "next/dynamic";
import type { ApexOptions } from "apexcharts";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

export type CptBarDatum = { cpt: string; count: number; gap?: boolean };

export default function RvuCptBarChart({ data }: { data: CptBarDatum[] }) {
  const chartHeight = Math.min(520, Math.max(280, 56 + data.length * 28));

  const series = [
    {
      name: "Count",
      data: data.map((d) => ({
        x: d.cpt,
        y: d.count,
        fillColor: d.gap ? "#EF4444" : "#22D3EE",
      })),
    },
  ];

  const options: ApexOptions = {
    chart: {
      type: "bar",
      toolbar: { show: false },
      foreColor: "#98A2B3",
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 8,
        distributed: true,
      },
    },
    dataLabels: { enabled: false },
    stroke: { show: false },
    xaxis: {
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: { style: { colors: "#98A2B3" } },
    },
    yaxis: {
      labels: { style: { colors: "#98A2B3" } },
    },
    grid: {
      borderColor: "rgba(255,255,255,0.06)",
    },
    tooltip: {
      theme: "dark",
      custom: ({ dataPointIndex }) => {
        const row = data[dataPointIndex];
        const title = row?.cpt || "";
        const count = row?.count ?? 0;
        const note = row?.gap ? "Potential gap (0 count)" : "Observed count";
        return `
          <div style="padding:10px 12px;">
            <div style="font-size:12px;opacity:.9;">${title}</div>
            <div style="font-size:18px;font-weight:600;margin-top:4px;">${count}</div>
            <div style="font-size:11px;opacity:.65;margin-top:6px;">${note}</div>
          </div>
        `;
      },
    },
    colors: ["#22D3EE", "#EF4444"],
    fill: { opacity: 1 },
  };

  return (
    <div className="w-full" style={{ height: chartHeight }}>
      <ReactApexChart options={options} series={series} type="bar" height={chartHeight} />
    </div>
  );
}

