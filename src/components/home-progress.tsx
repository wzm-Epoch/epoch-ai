"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, FlaskConical, Target } from "lucide-react";
import { sections } from "@/lib/sections.mjs";
import { useProgress } from "@/lib/progress-store";
import { issueLabel } from "@/lib/presentation";
import type { PaperMeta } from "@/lib/catalog";

type PaperLink = Pick<PaperMeta, "paperId" | "slug" | "title" | "issueNumber" | "experimentIds">;

export function ContinueLearning({ papers }: { papers: PaperLink[] }) {
  const { snapshot } = useProgress();
  const started = papers.filter(({ paperId }) => snapshot.reading[paperId]);
  const recent = started.sort((a, b) => (snapshot.reading[b.paperId].lastOpenedAt ?? "")
    .localeCompare(snapshot.reading[a.paperId].lastOpenedAt ?? ""))[0];
  const paper = recent ?? papers[0];
  const section = sections.find(({ id }) => id === snapshot.reading[paper?.paperId]?.lastSection);
  return <>
    <div className="hero-actions">
      <Link className="button button-primary" href={paper ? "/papers/" + paper.slug + "/" + (section ? "#" + section.id : "") : "/papers/"}>
        {recent ? "继续学习" : paper ? "开始第 " + String(paper.issueNumber).padStart(2, "0") + " 期" : "浏览论文库"} <ArrowRight size={18} />
      </Link>
      <Link className="button button-secondary" href="/roadmap/">查看学习路线</Link>
    </div>
    {recent && <p className="resume-note">{issueLabel(recent.issueNumber)} · {recent.title}{section && " · " + section.title}</p>}
  </>;
}

export function HomeProgress({ papers }: { papers: PaperLink[] }) {
  const { snapshot } = useProgress();
  const read = papers.reduce((count, paper) => count + sections.filter(({ id }) => snapshot.reading[paper.paperId]?.readSections.includes(id)).length, 0);
  const work = papers.flatMap(({ experimentIds }) => experimentIds);
  const done = work.filter((id) => snapshot.experiments[id]?.status === "done").length;
  const answers = snapshot.attempts.length;
  const items = [
    { label: "已读章节", value: read, total: papers.length * sections.length, icon: BookOpen, color: "violet", href: "/papers/" },
    { label: "实验已完成", value: done, total: work.length, icon: FlaskConical, color: "blue", href: "/experiments/" },
    { label: "自测提交", value: answers, icon: Target, color: "teal", href: "/quiz/" },
  ];
  return <div className="metrics-grid">{items.map(({ label, value, total, icon: Icon, color, href }) =>
    <Link className="metric" href={href} key={label}><span className={"metric-icon " + color}><Icon size={22} /></span>
      <span><span className="metric-title">{label}</span><strong>{value}</strong>{total !== undefined && <span className="metric-total"> / {total}</span>}</span>
      <ArrowRight size={17} className="metric-arrow" />
    </Link>)}</div>;
}
