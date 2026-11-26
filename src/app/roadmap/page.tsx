import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Clock3, Route } from "lucide-react";
import { PageHead } from "@/components/common";
import { roadmap, getPaper } from "@/lib/catalog";
import { issueLabel } from "@/lib/presentation";

export const metadata: Metadata = { title: "学习路线" };

export default function RoadmapPage() {
  return <><PageHead title="学习路线" description="依次理解泛化、梯度和卷积。熟悉先修知识时，也可以直接打开任一期。" />
    <section className="roadmap-box"><div className="roadmap-heading"><span className="metric-icon violet"><Route size={24} /></span><div><h2>机器学习与神经网络基础</h2><p>理解模型如何学习，以及如何判断它学得是否可靠。</p></div></div>
    <ol className="timeline">{roadmap.map((node) => {
      const paper = getPaper(node.paperId)!;
      return <li key={node.id}><span className="time-number">{String(paper.issueNumber).padStart(2, "0")}</span><div className="timeline-card">
        <div className="timeline-main"><div><p className="paper-overline">{issueLabel(paper.issueNumber)} <span className="divider-dot" /> <Clock3 size={15} /> {paper.minutes} 分钟</p>
          <h3><Link href={"/papers/" + paper.slug + "/"}>{paper.title}</Link></h3><p>{node.goal}</p></div>
          <Link className="button button-secondary" href={"/papers/" + paper.slug + "/"}>去阅读 <ArrowUpRight size={16} /></Link></div>
        {node.prerequisiteIds.length > 0 && <div className="timeline-prerequisites">前置知识 {node.prerequisiteIds.map((id) => {
          const previous = getPaper(roadmap.find((item) => item.id === id)!.paperId)!;
          return <Link key={id} href={"/papers/" + previous.slug + "/#prerequisites"}>{previous.title}</Link>;
        })}</div>}
      </div></li>;
    })}</ol></section>
  </>;
}
