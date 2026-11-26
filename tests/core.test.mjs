import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { paperSchema, sidecarSchema } from "../src/lib/content-schema.mjs";
import { emptySnapshot, parseSnapshot, BACKUP_MAX_BYTES } from "../src/lib/progress-schema.mjs";
import { scoreQuiz } from "../src/lib/scoring.mjs";
import { scheduleStatus } from "../src/lib/schedule.mjs";
import { splitFrontmatter, validateBody, validateQuiz } from "../scripts/validate-content.mjs";

const paperPath = new URL("../content/papers/machine-learning.mdx", import.meta.url);
const quizPath = new URL("../content/papers/machine-learning.json", import.meta.url);
const { metadata, body } = splitFrontmatter(readFileSync(paperPath, "utf8"), "第 01 期", parse);
const paper = paperSchema.parse(metadata);
const sidecar = sidecarSchema.parse(JSON.parse(readFileSync(quizPath, "utf8")));
const routes = new Map([["/papers/backpropagation/", new Set(["method"])], ["/experiments/tree-depth/", null]]);

test("拒绝不合规的出版时间、难度和学习时长", () => {
  assert.equal(paperSchema.safeParse({ ...paper, publishedAt: "2026-11-24T20:00:00" }).success, false);
  assert.equal(paperSchema.safeParse({ ...paper, difficulty: 6 }).success, false);
  assert.equal(paperSchema.safeParse({ ...paper, minutes: 121 }).success, false);
  assert.equal(paperSchema.safeParse({ ...paper, status: "draft" }).success, false);
});

test("筛掉非法 MDX、断链和未知引用，校验固定章节", () => {
  validateBody(body, paper, sidecar, "第 01 期", routes);
  for (const [text, expected] of [
    ["export const sample = 1", /禁止/],
    ["<div />", /未允许/],
    [`<LessonDemo id="bad-id" />`, /未知的教学演示/],
    ["{42}", /禁止/],
    ["[不存在](/papers/unknown/)", /内部链接不存在/],
    ["<Citation refId=\"none\" locator=\"第 1 节\" />", /缺少可解析/],
  ]) {
    assert.throws(() => validateBody(body + "\n\n" + text + "\n", paper, sidecar, "第 01 期", routes), expected);
  }
  assert.throws(() => validateBody(body.replace("## 前置知识", "## 自拟章节"), paper, sidecar, "第 01 期", routes), /十节/);
  const badQuiz = structuredClone(sidecar.quiz);
  badQuiz.questions[0].correct = ["made-up"];
  assert.throws(() => validateQuiz(badQuiz, "第 01 期"), /未知选项/);
});

test("多选全对才得分，开放题只供自评且保存原作答", () => {
  const choose = sidecar.quiz.questions[0];
  const multi = sidecar.quiz.questions[1];
  const open = sidecar.quiz.questions[2];
  const partial = scoreQuiz(sidecar.quiz, { [choose.id]: choose.correct, [multi.id]: [multi.correct[0]], [open.id]: " 我的记录 " });
  assert.equal(partial.score, 1);
  assert.equal(partial.total, 2);
  assert.equal(partial.answers[2].correct, null);
  assert.equal(partial.answers[2].response, "我的记录");
  assert.equal(scoreQuiz(sidecar.quiz, { [choose.id]: choose.correct, [multi.id]: [...multi.correct].reverse() }).score, 2);
  assert.equal(scoreQuiz(sidecar.quiz, { [choose.id]: choose.correct, [multi.id]: multi.options.map((option) => option.id) }).score, 1);
});

test("档案迁移、历史成绩保留和损坏备份拒绝", () => {
  const migrated = parseSnapshot(JSON.stringify({
    schemaVersion: 0, updatedAt: "2026-11-24T12:00:00Z",
    read: { "issue-1": ["method", "method", "results"] },
  }));
  assert.deepEqual(migrated.reading["issue-1"].readSections, ["method", "results"]);
  assert.equal(migrated.reading["issue-1"].lastSection, "results");
  const quiz = scoreQuiz(sidecar.quiz, {});
  const snapshot = { ...emptySnapshot(), attempts: [{
    attemptId: "5c133448-8c88-406a-a647-8f1700333cc5", paperId: "issue-1", quizId: "legacy-quiz",
    revision: 1, submittedAt: "2026-11-24T12:00:00Z", ...quiz,
  }] };
  assert.deepEqual(parseSnapshot(JSON.stringify(snapshot)), snapshot);
  assert.throws(() => parseSnapshot("{broken"), /有效的 JSON/);
  assert.throws(() => parseSnapshot(JSON.stringify({ ...snapshot, schemaVersion: 9 })), /暂不支持/);
  assert.throws(() => parseSnapshot(JSON.stringify({ ...snapshot, attempts: [{ ...snapshot.attempts[0], score: 2 }] })), /字段无效/);
  assert.throws(() => parseSnapshot("中".repeat(BACKUP_MAX_BYTES / 2)), /超过/);
});

test("按北京时间周六 08:00 判断更新目标和延期", () => {
  const first = Date.parse("2026-11-24T10:00:00+08:00");
  const before = Date.parse("2026-11-28T07:59:00+08:00");
  const target = Date.parse("2026-11-28T08:00:00+08:00");
  assert.equal(scheduleStatus(first, first, before).next, target);
  assert.equal(scheduleStatus(first, first, before).delayed, false);
  assert.equal(scheduleStatus(first, first, target).delayed, true);
  assert.equal(scheduleStatus(first, target, target).delayed, false);
});
