import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ClipboardCheck } from "lucide-react";
import { PageHead } from "@/components/common";
import { papers } from "@/lib/catalog";
import { issueLabel } from "@/lib/presentation";

export const metadata: Metadata = { title: "自测中心" };

export default function QuizPage() {
  return <><PageHead title="自测中心" description="完成客观题后查看得分。开放题可对照参考答案，错题可回到对应章节复习。" />
    {papers.length ? <div className="listing">{papers.map((paper) => <article className="list-card" key={paper.paperId}>
      <span className="metric-icon teal"><ClipboardCheck size={23} /></span><div>
        <div className="paper-overline">{issueLabel(paper.issueNumber)} <span className="divider-dot" /> {paper.quiz.questions.length} 道题</div>
        <h2><Link href={"/quiz/" + paper.slug + "/"}>{paper.title}</Link></h2>
        <p>{paper.quiz.questions.filter((q) => q.type !== "open").length} 道客观题 · {paper.quiz.questions.filter((q) => q.type === "open").length} 道开放题</p></div>
        <Link href={"/quiz/" + paper.slug + "/"} className="button button-secondary">开始自测 <ArrowUpRight size={17} /></Link>
      </article>)}</div> : <p className="empty">尚无已发布的自测。</p>}
  </>;
}
