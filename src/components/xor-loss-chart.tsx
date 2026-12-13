"use client";

import { CartesianGrid, Label, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type LossPoint = { epoch: number; loss: number };

export default function XorLossChart({ history }: { history: LossPoint[] }) {
  return <ResponsiveContainer width="100%" height={224} minWidth={0}>
    <LineChart data={history} margin={{ top: 10, right: 22, bottom: 20, left: 1 }} accessibilityLayer>
      <CartesianGrid stroke="#e8e0f4" vertical={false} />
      <XAxis type="number" dataKey="epoch" domain={[0, "dataMax"]} tickCount={5} allowDecimals={false}
        tick={{ fill: "#514961", fontSize: 11 }} tickLine={false} minTickGap={17}>
        <Label value="已完成的训练轮数" position="insideBottom" offset={-15} style={{ fill: "#514961", fontSize: 11 }} />
      </XAxis>
      <YAxis width={46} domain={[0, "auto"]} tick={{ fill: "#514961", fontSize: 11 }} tickLine={false} />
      <Tooltip labelFormatter={(epoch) => "第 " + epoch + " 轮"}
        formatter={(loss) => [Number(loss).toFixed(8), "半均方误差"]} />
      <Line type="linear" dataKey="loss" name="半均方误差" stroke="#5739c7" strokeWidth={2.5}
        dot={false} isAnimationActive={false} />
    </LineChart>
  </ResponsiveContainer>;
}
