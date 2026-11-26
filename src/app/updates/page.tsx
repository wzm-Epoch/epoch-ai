import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, PencilLine, Plus } from "lucide-react";
import { PageHead } from "@/components/common";
import { UpdateClock } from "@/components/update-clock";
import { getPaper, updates } from "@/lib/catalog";
import { displayTime, issueLabel } from "@/lib/presentation";

export const metadata: Metadata = { title: "更新记录" };

export default function UpdatePage() {
  const publications = updates.filter(({ type }) => type === "publication");
  return <><PageHead title="更新记录" description="按实际发布时间查看新增论文和历史修订。" />
    <UpdateClock first={publications.at(-1)?.at} latest={publications[0]?.at} />
    <div className="listing updates-list">{updates.length ? updates.map((entry) => {
      const paper = getPaper(entry.paperId)!;
      return <article key={entry.id} className="list-card">
        <span className={"metric-icon " + (entry.type === "publication" ? "blue" : "violet")}>{entry.type === "publication" ? <Plus size={22} /> : <PencilLine size={22} />}</span>
        <div><div className="paper-overline">{entry.type === "publication" ? "新增" : "纠错"} <span className="divider-dot" /> {issueLabel(paper.issueNumber)} <span className="divider-dot" /> 修订 {entry.version}</div>
          <h2><Link href={"/papers/" + paper.slug + "/"}>{paper.title}</Link></h2><p>{entry.summary}</p><small>{displayTime(entry.at)}</small></div>
        <Link className="button button-secondary" href={"/papers/" + paper.slug + "/"}>查看论文 <ArrowUpRight size={17} /></Link>
      </article>;
    }) : <p className="empty">暂无更新记录。</p>}</div>
  </>;
}
