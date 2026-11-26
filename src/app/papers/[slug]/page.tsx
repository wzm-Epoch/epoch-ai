import type { Metadata } from "next";
import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Clock3 } from "lucide-react";
import { loadPaper } from "@/generated/mdx";
import { getPaperBySlug, getPaper, papers, topicLabels } from "@/lib/catalog";
import { displayDate, issueLabel } from "@/lib/presentation";
import { sections } from "@/lib/sections.mjs";
import { Breadcrumb } from "@/components/common";
import { PaperChart } from "@/components/paper-chart";
import { LessonDemo } from "@/components/lesson-demo";
import type { lessonDemos } from "@/lib/lesson-demos.mjs";
import { SelfCheck } from "@/components/self-check";
import { ReadButton, ReadingProgress } from "@/components/reading-progress";
import { StorageStatus } from "@/components/storage-status";

type Params = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return papers.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const paper = getPaperBySlug((await params).slug);
  return paper ? { title: paper.title, description: paper.summary } : {};
}

export default async function PaperPage({ params }: Params) {
  const { slug } = await params;
  const paper = getPaperBySlug(slug);
  if (!paper || !Object.hasOwn(loadPaper, slug)) notFound();
  const { default: Body } = await loadPaper[slug as keyof typeof loadPaper]();
  const index = papers.findIndex(({ paperId }) => paperId === paper.paperId);
  const links = [[papers[index - 1], "上一期"], [papers[index + 1], "下一期"]] as const;

  const components: MDXComponents = {
    h2: ({ children }) => {
      const section = sections.find(({ title }) => children === title);
      if (!section) return <h2>{children}</h2>;
      const i = sections.indexOf(section);
      return <div className="reading-section-head" id={section.id}>
        <div><span aria-hidden="true" className="chapter-number">{String(i + 1).padStart(2, "0")}</span><h2>{children}</h2></div>
        <ReadButton paperId={paper.paperId} sectionId={section.id} />
      </div>;
    },
    Citation: ({ refId, locator }: { refId: string; locator: string }) => {
      const ref = paper.references.find((entry) => entry.refId === refId);
      return ref && <div className="citation"><span>论文事实</span><a href={ref.url}>{ref.name} · {locator} <ArrowUpRight size={14} /></a></div>;
    },
    PaperChart: ({ id }: { id: string }) => <PaperChart chart={paper.charts.find((chart) => chart.id === id)} references={paper.references} />,
    LessonDemo: ({ id }: { id: keyof typeof lessonDemos }) => <LessonDemo id={id} />,
    SelfCheck: () => <SelfCheck quiz={paper.quiz} slug={paper.slug} />,
  };

  return <>
    <Breadcrumb list="论文库" href="/papers/" current={paper.title} />
    <header className="paper-head">
      <div className="paper-overline"><span>{issueLabel(paper.issueNumber)}</span><span className="divider-dot" /><span>{paper.topicIds.map((id) => topicLabels[id]).join(" · ")}</span></div>
      <h1>{paper.title}</h1><p className="paper-full-title" lang="en">{paper.englishTitle}</p>
      <p className="paper-authors">{paper.authors.join("、")} · {paper.year}</p>
      <p className="paper-description">{paper.summary}</p>
      <div className="detail-badges"><span><Clock3 size={16} /> {paper.minutes} 分钟</span><span>难度 {paper.difficulty}/5</span><span>修订 {paper.contentVersion}</span></div>
      <div className="paper-head-actions"><a className="button button-primary" href={paper.sourceUrl}><BookOpen size={17} /> 阅读原文 <ArrowUpRight size={15} /></a>
      {paper.prerequisiteIds.map((id) => {
        const previous = getPaper(id)!;
        return <Link className="button button-secondary" href={"/papers/" + previous.slug + "/"} key={id}>先修 · {previous.title}</Link>;
      })}</div>
    </header>
    <StorageStatus />
    <div className="reader-layout">
      <ReadingProgress paperId={paper.paperId} />
      <article className="paper-prose"><Body components={components} />
        <div className="paper-sources"><h2>来源与发布时间</h2><ul>{paper.references.map((ref) => <li key={ref.refId}><a href={ref.url}>{ref.name}</a></li>)}</ul>
          <p>{paper.venue} · {paper.publishedAt && "本站发布 " + displayDate(paper.publishedAt)}{paper.originalIssueDate && " · 原推送 " + displayDate(paper.originalIssueDate)}</p>
        </div>
      </article>
    </div>
    <nav className="adjacent" aria-label="相邻期数">{links.map(([next, label], i) => next && <Link key={next.paperId} href={"/papers/" + next.slug + "/"}>
      {i === 0 ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}<span><small>{label}</small><strong>{next.title}</strong></span>
    </Link>)}</nav>
  </>;
}
