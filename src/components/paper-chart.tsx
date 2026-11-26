import type { Chart, PaperMeta } from "@/lib/catalog";
import { ChartLoader } from "./chart-loader";

const labels = { paper: "论文事实", teaching: "教学解释", replication: "复现实验" };

export function PaperChart({ chart, references }: { chart?: Chart; references: PaperMeta["references"] }) {
  if (!chart?.data.length) return <p className="notice">图表数据暂缺，可以继续阅读本节。</p>;
  const reference = references.find(({ refId }) => refId === chart.refId);
  return <figure className="paper-chart" aria-labelledby={"chart-" + chart.id}>
    <figcaption id={"chart-" + chart.id}><strong>{chart.title}</strong><span className="badge">{labels[chart.kind]}</span></figcaption>
    <p>{chart.summary}</p>
    {reference && <p className="chart-source"><a href={reference.url}>{reference.name} · {chart.locator}</a></p>}
    <ChartLoader chart={chart} />
    <div className="table-scroll" role="region" aria-label={chart.title + "数据"} tabIndex={0}>
      <table><caption className="sr-only">{chart.title}</caption>
        <thead><tr><th scope="col">{chart.xLabel}</th><th scope="col">{chart.yLabel}（{chart.unit}）</th></tr></thead>
        <tbody>{chart.data.map(({ label, value }) => <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}</tbody>
      </table>
    </div>
  </figure>;
}
