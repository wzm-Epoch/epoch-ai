"use client";

import { Bar, BarChart, CartesianGrid, Label, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Chart } from "@/lib/catalog";

export default function ChartVisual({ chart }: { chart: Chart }) {
  const { data, yLabel, unit } = chart;
  return <ResponsiveContainer width="100%" height={255} minWidth={0}>
    <BarChart data={data} margin={{ top: 12, right: 14, bottom: 13, left: 6 }} accessibilityLayer>
      <CartesianGrid stroke="#ece7fa" vertical={false} />
      <XAxis dataKey="label" tick={{ fill: "#444058", fontSize: 11 }} tickLine={false} interval={0} />
      <YAxis width={48} tick={{ fill: "#444058", fontSize: 11 }} tickLine={false} tickFormatter={(value: number) => value + unit}>
        <Label value={yLabel} angle={-90} position="insideLeft" offset={2} style={{ fill: "#444058", fontSize: 11 }} />
      </YAxis>
      <Tooltip formatter={(value) => [String(value) + unit, yLabel]} />
      <Bar name={yLabel} dataKey="value" fill="#694fce" radius={[6, 6, 0, 0]} maxBarSize={62} isAnimationActive={false} />
    </BarChart>
  </ResponsiveContainer>;
}
