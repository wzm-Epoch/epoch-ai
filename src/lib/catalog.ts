import type { z } from "zod";
import type { paperSchema, quizSchema, chartSchema, roadmapSchema, updateSchema, experimentSchema } from "./content-schema.mjs";
import paperData from "@/generated/papers.json";
import experimentData from "@/generated/experiments.json";
import roadmapData from "@/generated/roadmap.json";
import updateData from "@/generated/updates.json";
import topics from "@/generated/topics.json";

export type Quiz = z.infer<typeof quizSchema>;
export type Question = Quiz["questions"][number];
export type Chart = z.infer<typeof chartSchema>;
export type PaperMeta = z.infer<typeof paperSchema>;
export type Paper = PaperMeta & { quiz: Quiz; charts: Chart[] };
export type Experiment = z.infer<typeof experimentSchema> & { code: string };
export type RoadmapNode = z.infer<typeof roadmapSchema>[number];
export type Update = z.infer<typeof updateSchema>[number];

export const papers = paperData as Paper[];
export const experiments = experimentData as Experiment[];
export const roadmap = roadmapData as RoadmapNode[];
export const updates = [...updateData as Update[]].sort((a, b) => Date.parse(b.at) - Date.parse(a.at) ||
  (papers.find((p) => p.paperId === b.paperId)?.issueNumber ?? 0) - (papers.find((p) => p.paperId === a.paperId)?.issueNumber ?? 0));
export const topicLabels: Record<string, string> = topics;

export function getPaper(paperId: string) {
  return papers.find((paper) => paper.paperId === paperId);
}

export function getPaperBySlug(slug: string) {
  return papers.find((paper) => paper.slug === slug);
}

export function getExperiment(id: string) {
  return experiments.find((experiment) => experiment.id === id);
}

export function listPaperMetadata() {
  return papers.map((paper) => { const { quiz, charts, ...metadata } = paper; void quiz; void charts; return metadata; });
}
