import type { Metadata } from "next";
import { PageHead } from "@/components/common";
import { PaperFilters } from "@/components/paper-filters";
import { listPaperMetadata, topicLabels } from "@/lib/catalog";

export const metadata: Metadata = { title: "论文库" };

export default function PapersPage() {
  return <><PageHead title="论文库" description="从中文导读、原文与公式中理解每篇论文的核心问题。" />
    <PaperFilters papers={listPaperMetadata()} topics={topicLabels} /></>;
}
