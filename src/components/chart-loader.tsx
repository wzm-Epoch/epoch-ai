"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Chart } from "@/lib/catalog";

const Visual = dynamic(() => import("./chart-visual"), { ssr: false, loading: () => <p role="status">正在加载交互图表…</p> });

export function ChartLoader({ chart }: { chart: Chart }) {
  const [open, setOpen] = useState(false);
  return <div>
    <button className="button button-secondary" type="button" aria-expanded={open} aria-controls={"visual-" + chart.id} onClick={() => setOpen(!open)}>
      {open ? "收起交互图表" : "查看交互图表"}
    </button>
    <div id={"visual-" + chart.id} className={open ? "chart-visual" : undefined}>{open && <Visual chart={chart} />}</div>
  </div>;
}
