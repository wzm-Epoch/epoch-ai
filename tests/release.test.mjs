import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdtemp, mkdir, readdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { splitFrontmatter } from "../scripts/validate-content.mjs";

const project = fileURLToPath(new URL("../", import.meta.url));
const runValidator = (source) => spawnSync(process.execPath, [
  resolve(project, "scripts/prepare-content.mjs"), "--check", "--source-root", source,
], { cwd: project, encoding: "utf8" });

test("周更演练：草稿隔离、发布、重复记录、纠错、错误保留旧输出", async (context) => {
  const source = await mkdtemp(resolve(project, ".release-rehearsal-"));
  context.after(async () => {
    const suffix = relative(await realpath(project), await realpath(source));
    assert.match(suffix, /^\.release-rehearsal-[A-Za-z0-9]+$/);
    await rm(source, { recursive: true, force: true });
  });

  const local = (...parts) => resolve(source, ...parts);
  const read = (path) => readFile(local(path), "utf8");
  const readJson = async (path) => JSON.parse(await read(path));
  const write = (path, data) => writeFile(local(path), data, "utf8");
  const writeJson = (path, data) => write(path, JSON.stringify(data, null, 2) + "\n");

  await cp(resolve(project, "content"), local("content"), { recursive: true });
  const experimentDirs = await readdir(resolve(project, "experiments"), { withFileTypes: true });
  for (const dir of experimentDirs) {
    if (!dir.isDirectory() || dir.name === "data" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(dir.name)) continue;
    await cp(resolve(project, "experiments", dir.name), local("experiments", dir.name), { recursive: true });
  }
  const papers = await Promise.all((await readdir(local("content/papers")))
    .filter((name) => name.endsWith(".mdx")).map(async (name) => {
      const path = "content/papers/" + name;
      return splitFrontmatter(await read(path), path, parse).metadata;
    }));
  const baseline = runValidator(source);
  assert.equal(baseline.status, 0, baseline.stderr);
  const counts = baseline.stdout.match(/已发布论文 (\d+) 篇，实验 (\d+) 项/);
  assert.ok(counts, baseline.stdout);
  const [, publishedPapers, publishedExperiments] = counts.map(Number);
  const assertCounts = (result, papers, experiments) => {
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes("已发布论文 " + papers + " 篇，实验 " + experiments + " 项。"), result.stdout);
  };
  let issueNumber = Math.max(0, ...papers.map((paper) => paper.issueNumber)) + 1;
  while (papers.some((paper) => paper.paperId === "issue-" + issueNumber)) issueNumber++;
  const paperId = "issue-" + issueNumber;
  const slug = "rehearsal-" + issueNumber;
  const experimentId = slug + "-example";
  const quizId = slug + "-quiz";
  const firstPath = "content/papers/machine-learning.mdx";
  const firstBody = await read(firstPath);
  let draft = firstBody
    .replace('paperId: "issue-1"', 'paperId: "' + paperId + '"')
    .replace('slug: "machine-learning"', 'slug: "' + slug + '"')
    .replace("issueNumber: 1", "issueNumber: " + issueNumber)
    .replace(/^contentVersion: \d+$/m, "contentVersion: 1")
    .replace(/^doi:.*\r?\n/m, "")
    .replace(/^originalIssueDate:.*\r?\n/m, "")
    .replace(/^publishedAt:.*\r?\n/m, "")
    .replace('status: "published"', 'status: "draft"')
    .replace("experimentIds: [\"tree-depth\"]", 'experimentIds: ["' + experimentId + '"]')
    .replaceAll('/experiments/tree-depth/', '/experiments/' + experimentId + '/')
    .replace('quizId: "machine-learning-quiz"', 'quizId: "' + quizId + '"');
  const draftPath = "content/papers/" + slug + ".mdx";
  await write(draftPath, draft);
  const linked = await readJson("content/papers/machine-learning.json");
  linked.quiz.id = quizId;
  linked.quiz.paperId = paperId;
  await writeJson("content/papers/" + slug + ".json", linked);
  await mkdir(local("experiments", experimentId));
  const experiment = await readJson("experiments/tree-depth/experiment.json");
  const prefix = "experiments/" + experimentId + "/";
  await writeJson(prefix + "experiment.json", {
    ...experiment, id: experimentId, paperId, sourceFile: prefix + "run.py", requirementsFile: prefix + "requirements.txt",
  });
  await write(prefix + "run.py", await read("experiments/tree-depth/run.py"));
  await write(prefix + "requirements.txt", await read("experiments/tree-depth/requirements.txt"));

  let result = runValidator(source);
  assertCounts(result, publishedPapers, publishedExperiments);
  const stale = await readFile(resolve(project, "out", "index.html"), "utf8").catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (stale) assert.equal(stale.includes("/papers/" + slug + "/"), false);

  const publishTime = "2030-01-05T08:00:00+08:00";
  draft = draft.replace('status: "draft"', 'status: "published"').replace(/^status: "published"$/m, '$&\npublishedAt: "' + publishTime + '"');
  await write(draftPath, draft);
  const nodes = await readJson("content/roadmap.json");
  const order = Math.max(0, ...nodes.map((node) => node.order)) + 1;
  nodes.push({ id: slug, order, paperId, prerequisiteIds: [], goal: "独立的发布演练材料" });
  await writeJson("content/roadmap.json", nodes);
  const releases = await readJson("content/updates.json");
  const publication = { id: paperId + "-v1", type: "publication", paperId, version: 1, at: publishTime, summary: "周更演练" };
  releases.push(publication);
  await writeJson("content/updates.json", releases);
  result = runValidator(source);
  assertCounts(result, publishedPapers + 1, publishedExperiments + 1);
  assertCounts(runValidator(source), publishedPapers + 1, publishedExperiments + 1);

  await writeJson("content/updates.json", [...releases, publication]);
  result = runValidator(source);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /重复/);

  const nextVersion = Number(firstBody.match(/^contentVersion: (\d+)$/m)[1]) + 1;
  await write(firstPath, firstBody.replace(/^contentVersion: \d+$/m, "contentVersion: " + nextVersion));
  await writeJson("content/updates.json", [...releases, {
    id: "issue-1-v" + nextVersion, type: "correction", paperId: "issue-1", version: nextVersion, at: publishTime, summary: "保留原期号、slug 与题组"
  }]);
  result = runValidator(source);
  assert.equal(result.status, 0, result.stderr);
  for (const slug of ["machine-learning", "backpropagation", "lenet"]) {
    assert.match(await read("content/papers/" + slug + ".mdx"), new RegExp('slug: "' + slug + '"'));
  }
  assert.equal((await readJson("content/papers/machine-learning.json")).quiz.revision, 1);
  await write(draftPath, draft + "\n\n<script />\n");
  result = runValidator(source);
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes(draftPath), result.stderr);
  if (stale) assert.equal(await readFile(resolve(project, "out", "index.html"), "utf8"), stale);
});
