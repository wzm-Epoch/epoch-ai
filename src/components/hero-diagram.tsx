import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight, Layers3 } from "lucide-react";
import type { PaperMeta } from "@/lib/catalog";
import { issueLabel } from "@/lib/presentation";

const input = [[12, 28], [12, 72]];
const hidden = [[50, 12], [50, 38], [50, 62], [50, 88]];
const output = [[88, 50]];
const edges = [...input.flatMap((from) => hidden.map((to) => ({ from, to }))),
  ...hidden.map((from) => ({ from, to: output[0] }))];

export function HeroDiagram({ latest }: { latest: PaperMeta | undefined }) {
  return <div className="hero-visual">
    <div className="hero-grid" aria-hidden="true" />
    <div className="orbit orbit-one" aria-hidden="true" /><div className="orbit orbit-two" aria-hidden="true" />
    <div className="orbit orbit-three" aria-hidden="true" /><div className="hero-spark spark-one" aria-hidden="true" /><div className="hero-spark spark-two" aria-hidden="true" />
    <Link href="/papers/backpropagation/" className="network-card" aria-label="2→4→1 神经网络，阅读反向传播">
      <div className="network-top"><span><span className="network-dot" /> 前馈神经网络</span><span className="network-dim">2 → 4 → 1</span></div>
      <div className="network-graph" aria-hidden="true">
        {edges.map(({ from, to }, i) => {
          const dx = (to[0] - from[0]) * 2.4;
          const dy = to[1] - from[1];
          return <i className="network-edge" key={i} style={{ "--x": from[0], "--y": from[1], "--width": Math.hypot(dx, dy) / 2.4, "--angle": Math.atan2(dy, dx) + "rad" } as CSSProperties} />;
        })}
        {[input, hidden, output].map((layer, index) => layer.map(([x, y]) =>
          <i key={x + "," + y} className={"network-node node-" + index} style={{ left: x + "%", top: y + "%" }} />))}
      </div>
      <div className="network-labels"><span>输入层</span><span>隐藏层</span><span>输出层</span></div>
    </Link>
    {latest && <Link href={"/papers/" + latest.slug + "/"} className="latest-float"><span className="latest-icon"><Layers3 size={24} strokeWidth={1.8} /></span><span className="latest-copy"><span>最新发布 · {issueLabel(latest.issueNumber)}</span><strong>{latest.title}</strong></span><ArrowUpRight size={18} /></Link>}
  </div>;
}
