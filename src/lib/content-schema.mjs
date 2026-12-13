import { z } from "zod";

const text = z.string().trim().min(1);
const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const list = z.array(id);
const version = z.number().int().min(1);
const date = z.iso.datetime({ offset: true });
const url = z.url({ protocol: /^https$/ });
const reference = z.strictObject({ refId: id, name: text, url, type: z.enum(["paper", "publisher", "secondary", "dataset", "teaching"]) });

export const paperSchema = z.strictObject({
  schemaVersion: z.literal(1), paperId: id, slug: id, issueNumber: version, title: text,
  englishTitle: text, authors: z.array(text).min(1), year: z.number().int().min(1900),
  venue: text, sourceUrl: url, doi: z.string().regex(/^10\.\d{4,}\/.+/).optional(),
  summary: text, topicIds: list.min(1), difficulty: z.number().int().min(1).max(5),
  minutes: z.number().int().min(60).max(180), studyMinutes: z.array(version).min(4),
  status: z.enum(["draft", "published"]), contentVersion: version, references: z.array(reference).min(1),
  originalIssueDate: z.iso.date().optional(), publishedAt: date.optional(),
  prerequisiteIds: list, experimentIds: list.min(1), quizId: id,
}).superRefine((paper, ctx) => {
  if (paper.studyMinutes.reduce((sum, minutes) => sum + minutes, 0) !== paper.minutes) {
    ctx.addIssue({ code: "custom", path: ["studyMinutes"], message: "分段时长之和必须与 minutes 一致" });
  }
  if ((paper.status === "published") !== Boolean(paper.publishedAt)) {
    ctx.addIssue({ code: "custom", path: ["publishedAt"], message: "只有已发布的稿件才有带时区的发布时间" });
  }
});

const questionBase = z.strictObject({ id, prompt: text, explanation: text, sectionId: id });
const options = z.array(z.strictObject({ id, label: text })).min(2);
export const quizSchema = z.strictObject({
  id, paperId: id, revision: version,
  questions: z.array(z.discriminatedUnion("type", [
    questionBase.extend({ type: z.literal("single"), options, correct: list.length(1) }),
    questionBase.extend({ type: z.literal("multiple"), options, correct: list.min(2) }),
    questionBase.extend({ type: z.literal("open"), answer: text }),
  ])).min(1),
});

export const chartSchema = z.strictObject({
  id, title: text, summary: text, xLabel: text, yLabel: text, unit: text,
  kind: z.enum(["paper", "teaching", "replication"]), refId: id.optional(), locator: text.optional(),
  data: z.array(z.strictObject({ label: text, value: z.number() })).min(1),
});

export const sidecarSchema = z.strictObject({ quiz: quizSchema, charts: z.array(chartSchema) });
export const roadmapSchema = z.array(z.strictObject({ id, order: version, paperId: id, prerequisiteIds: list, goal: text }));
export const updateSchema = z.array(z.strictObject({
  id, type: z.enum(["publication", "correction"]), paperId: id, version, at: date, summary: text,
}));

export const experimentSchema = z.strictObject({
  id, paperId: id, type: z.enum(["teaching", "replication"]), title: text, stack: text, goal: text,
  source: text, datasetUrl: url.optional(), datasetTerms: text, termsUrl: url.optional(),
  environment: text, seed: z.number().int().nonnegative().nullable(), config: text,
  metrics: text, expected: text, install: z.array(text).min(1), command: text,
  sourceFile: text, requirementsFile: text, fullCommand: text.optional(),
  fullStatus: z.enum(["pending", "run"]).optional(),
  run: z.strictObject({ at: date, environment: text, command: text, config: text, seconds: z.number().nonnegative(), output: text }).optional(),
});
