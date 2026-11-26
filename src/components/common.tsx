import Link from "next/link";
import { ArrowRight, ArrowUpRight, BrainCircuit, Workflow, Layers3, Clock3, ChevronRight } from "lucide-react";
import type { PaperMeta } from "@/lib/catalog";
import { issueLabel } from "@/lib/presentation";

export function PageHead({ title, description }: { title: string; description: string }) {
  return <header className="page-head"><h1>{title}</h1><p>{description}</p></header>;
}

export function Breadcrumb({ list, href, current }: { list: string; href: string; current: string }) {
  return <nav className="breadcrumb" aria-label="当前位置"><Link href="/">首页</Link><ChevronRight size={14} /><Link href={href}>{list}</Link><ChevronRight size={14} /><span aria-current="page">{current}</span></nav>;
}

export function ArrowLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link className="text-link" href={href}>{children}<ArrowRight size={17} /></Link>;
}

const paperIcons = [Workflow, BrainCircuit, Layers3];

export function PaperCard({ paper, topics }: { paper: PaperMeta; topics: Record<string, string> }) {
  const theme = (paper.issueNumber - 1) % 3;
  const Icon = paperIcons[theme];
  return <article className="paper-card">
    <div className={"card-art card-art-" + theme} aria-hidden="true"><div className="card-art-grid" /><div className="card-art-icon"><Icon size={31} strokeWidth={1.6} /></div><span className="art-orbit art-orbit-one" /><span className="art-orbit art-orbit-two" /><span className="art-point" /></div>
    <div className="paper-card-body">
      <div className="paper-overline"><span>{issueLabel(paper.issueNumber)}</span><span className="divider-dot" /><span>{topics[paper.topicIds[0]]}</span></div>
      <h3><Link href={"/papers/" + paper.slug + "/"} className="card-title">{paper.title}<ArrowUpRight size={18} /></Link></h3>
      <p className="english-title" lang="en">{paper.englishTitle}</p>
      <p className="card-summary">{paper.summary}</p>
      <div className="card-meta"><span><Clock3 size={15} /> {paper.minutes} 分钟</span><span>难度 {paper.difficulty}/5</span></div>
    </div>
  </article>;
}
