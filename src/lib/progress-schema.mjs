import { z } from "zod";

const safeId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const ids = z.array(safeId);
const stamp = z.iso.datetime({ offset: true });
const rating = z.number().int().nonnegative();
const reading = z.strictObject({ readSections: ids, lastSection: safeId.optional(), lastOpenedAt: stamp.optional() });
const runStatus = z.enum(["pending", "running", "done"]);
const experiment = z.strictObject({
  status: runStatus, notes: z.string().max(5000), result: z.string().max(5000), updatedAt: stamp,
});

export const attemptSchema = z.strictObject({
  attemptId: z.uuid(), paperId: safeId, quizId: safeId, revision: rating.min(1), submittedAt: stamp,
  score: rating, total: rating,
  answers: z.array(z.strictObject({
    questionId: safeId, prompt: z.string().min(1), sectionId: safeId,
    selectedIds: ids, correct: z.boolean().nullable(), response: z.string().max(5000).optional(),
  })),
}).superRefine((attempt, ctx) => {
  const judged = attempt.answers.filter((answer) => answer.correct !== null);
  if (attempt.total !== judged.length || attempt.score !== judged.filter((answer) => answer.correct).length ||
    new Set(attempt.answers.map((answer) => answer.questionId)).size !== attempt.answers.length) {
    ctx.addIssue({ code: "custom", message: "自测题目或分数与历史记录不一致" });
  }
});

export const currentSnapshot = z.strictObject({
  schemaVersion: z.literal(1), updatedAt: stamp, reading: z.record(safeId, reading),
  experiments: z.record(safeId, experiment), attempts: z.array(attemptSchema),
}).superRefine((snapshot, ctx) => {
  const attemptIds = snapshot.attempts.map((attempt) => attempt.attemptId);
  if (new Set(attemptIds).size !== attemptIds.length) {
    ctx.addIssue({ code: "custom", path: ["attempts"], message: "答题记录有重复编号" });
  }
});

const legacySnapshot = z.strictObject({
  schemaVersion: z.literal(0), updatedAt: stamp, read: z.record(safeId, ids),
});

export const BACKUP_MAX_BYTES = 2 * 1024 * 1024;

export function emptySnapshot() {
  return { schemaVersion: 1, updatedAt: "1970-01-01T00:00:00.000Z", reading: {}, experiments: {}, attempts: [] };
}

export function parseSnapshot(raw) {
  if (new TextEncoder().encode(raw).byteLength > BACKUP_MAX_BYTES) throw new Error("档案超过 2 MB。");
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("档案不是有效的 JSON。");
  }
  if (data?.schemaVersion === 0) {
    const legacy = legacySnapshot.safeParse(data);
    if (!legacy.success) throw new Error("旧版档案结构无效。");
    data = {
      ...emptySnapshot(), updatedAt: legacy.data.updatedAt,
      reading: Object.fromEntries(Object.entries(legacy.data.read).map(([id, ids]) => [
        id, { readSections: [...new Set(ids)], lastSection: ids.at(-1), lastOpenedAt: legacy.data.updatedAt },
      ])),
    };
  }
  if (data?.schemaVersion !== 1) throw new Error("此档案版本暂不支持。");
  const validation = currentSnapshot.safeParse(data);
  if (!validation.success) throw new Error("档案字段无效，位置为 " + (validation.error.issues[0].path.join(".") || "档案根节点") + "。");
  return validation.data;
}
