import type { Metadata } from "next";
import { PageHead } from "@/components/common";
import { Archive } from "@/components/archive";
import { papers, experiments } from "@/lib/catalog";

export const metadata: Metadata = { title: "学习档案" };

export default function ProgressPage() {
  return <><PageHead title="学习档案" description="查看已读章节、实验记录和自测历史，按原章节复习错题。" />
    <Archive papers={papers.map(({ issueNumber, paperId, slug, title }) => ({ issueNumber, paperId, slug, title }))}
      experiments={experiments.map(({ id, title }) => ({ id, title }))} /></>;
}
