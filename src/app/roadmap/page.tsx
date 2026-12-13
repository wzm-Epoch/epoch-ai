import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Clock3, Route } from "lucide-react";
import plannedRoadmap from "../../../content/planned-roadmap.json";
import { PageHead } from "@/components/common";
import { roadmap, getPaper, getPaperBySlug } from "@/lib/catalog";
import { issueLabel } from "@/lib/presentation";

export const metadata: Metadata = { title: "学习路线" };

const plannedBySlug = new Map(plannedRoadmap.map((paper) => [paper.slug, paper]));
const plannedByStage = Map.groupBy(plannedRoadmap, ({ stage }) => stage);

export default function RoadmapPage() {
  const stages = [...plannedByStage].flatMap(([title, papers]) => {
    const entries = papers.filter(({ slug }) => !getPaperBySlug(slug));
    return entries.length ? [{ title, id: "stage-" + papers[0].slug, entries }] : [];
  });
  const upcomingCount = stages.reduce((count, { entries }) => count + entries.length, 0);
  return <><PageHead title="学习路线" description="从模型基础读到大模型的训练、推理、检索与评测。" />
    {upcomingCount > 0 && <nav className="roadmap-jump-links" aria-label="跳转到路线区段">
      <a className="text-link" href="#published-papers">已发布研读（{roadmap.length} 期）</a>
      <a className="text-link" href="#upcoming-papers">后续研读计划（{upcomingCount} 篇）</a>
    </nav>}
    <section className="roadmap-box" aria-labelledby="published-papers"><div className="roadmap-heading"><span className="metric-icon violet"><Route size={24} /></span><div><h2 id="published-papers">已发布研读</h2><p>按期学习，或直接打开熟悉先修知识的主题。</p></div></div>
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
    {upcomingCount > 0 && <section className="roadmap-box" aria-labelledby="upcoming-papers">
      <div className="roadmap-heading"><div>
        <h2 id="upcoming-papers">后续研读计划</h2>
        <p>按主题浏览待研读论文。每篇都可以打开原文、查看先修内容和计划练习。</p>
      </div></div>
      <nav className="roadmap-jump-links" aria-label="规划主题">
        {stages.map(({ title, id }) => <a key={id} className="text-link" href={"#" + id}>{title}</a>)}
      </nav>
      {stages.map(({ title, id, entries }) => (
        <section key={id} className="roadmap-stage" aria-labelledby={id}>
          <h3 id={id}>{title}</h3>
          <ol className="timeline" start={entries[0].issueNumber}>
            {entries.map(({ issueNumber, slug, title, goal, sourceUrl, prerequisiteSlugs }) => (
              <li key={slug} value={issueNumber} id={"plan-" + slug}>
                <span className="time-number" aria-hidden="true">{String(issueNumber).padStart(2, "0")}</span>
                <div className="timeline-card">
                  <div className="timeline-main">
                    <div><p className="paper-overline">{issueLabel(issueNumber)}</p><h4>{title}</h4><p>{goal}</p></div>
                    <a className="button button-secondary" href={sourceUrl} aria-label={"阅读原论文 · " + title}>
                      阅读原论文 <ArrowUpRight size={16} />
                    </a>
                  </div>
                  {prerequisiteSlugs.length > 0 && <div className="timeline-prerequisites">前置知识 {prerequisiteSlugs.map((prerequisite) => {
                    const published = getPaperBySlug(prerequisite);
                    if (published) return <Link key={prerequisite} href={"/papers/" + published.slug + "/"}>{published.title}</Link>;
                    const planned = plannedBySlug.get(prerequisite);
                    return planned && <a key={prerequisite} href={"#plan-" + planned.slug}>{planned.title}</a>;
                  })}</div>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>}
  </>;
}
