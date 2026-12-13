import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, FlaskConical } from "lucide-react";
import { PageHead } from "@/components/common";
import { hasBrowserExperiment } from "@/lib/browser-experiments.mjs";
import { experiments, getPaper } from "@/lib/catalog";
import { issueLabel } from "@/lib/presentation";

export const metadata: Metadata = { title: "实验中心" };

export default function ExperimentsPage() {
  return <><PageHead title="实验中心" description="在网页或本机运行教学实验，比较指标并保存运行记录。" />
    {experiments.length ? <div className="listing">{experiments.map((item) => {
      const paper = getPaper(item.paperId)!;
      return <article className="list-card" key={item.id}>
        <span className="metric-icon blue"><FlaskConical size={24} /></span>
        <div><div className="paper-overline">{issueLabel(paper.issueNumber)} <span className="divider-dot" /> {item.stack}
          {hasBrowserExperiment(item.id) && <> <span className="divider-dot" /> 可在网页运行</>}
        </div>
          <h2><Link href={"/experiments/" + item.id + "/"}>{item.title}</Link></h2><p>{item.goal}</p></div>
        <Link className="button button-secondary" href={"/experiments/" + item.id + "/"}>查看实验 <ArrowUpRight size={17} /></Link>
      </article>;
    })}</div> : <p className="empty">尚无已发布的实验。</p>}
  </>;
}
