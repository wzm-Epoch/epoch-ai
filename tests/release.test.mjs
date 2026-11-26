import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdtemp, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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
  for (const id of ["tree-depth", "xor", "lenet-mnist"]) {
    await cp(resolve(project, "experiments", id), local("experiments", id), { recursive: true });
  }
  const firstPath = "content/papers/machine-learning.mdx";
  const firstBody = await read(firstPath);
  let draft = firstBody
    .replace('paperId: "issue-1"', 'paperId: "issue-4"')
    .replace('slug: "machine-learning"', 'slug: "draft-only"')
    .replace("issueNumber: 1", "issueNumber: 4")
    .replace(/^contentVersion: \d+$/m, "contentVersion: 1")
    .replace(/^doi:.*\r?\n/m, "")
    .replace(/^originalIssueDate:.*\r?\n/m, "")
    .replace(/^publishedAt:.*\r?\n/m, "")
    .replace('status: "published"', 'status: "draft"')
    .replace("experimentIds: [\"tree-depth\"]", 'experimentIds: ["draft-example"]')
    .replaceAll('/experiments/tree-depth/', '/experiments/draft-example/')
    .replace('quizId: "machine-learning-quiz"', 'quizId: "draft-example-quiz"');
  const draftPath = "content/papers/draft-only.mdx";
  await write(draftPath, draft);
  const linked = await readJson("content/papers/machine-learning.json");
  linked.quiz.id = "draft-example-quiz";
  linked.quiz.paperId = "issue-4";
  await writeJson("content/papers/draft-only.json", linked);
  await mkdir(local("experiments/draft-example"));
  const experiment = await readJson("experiments/tree-depth/experiment.json");
  const prefix = "experiments/draft-example/";
  await writeJson(prefix + "experiment.json", {
    ...experiment, id: "draft-example", paperId: "issue-4", sourceFile: prefix + "run.py", requirementsFile: prefix + "requirements.txt",
  });
  await write(prefix + "run.py", await read("experiments/tree-depth/run.py"));
  await write(prefix + "requirements.txt", await read("experiments/tree-depth/requirements.txt"));

  let result = runValidator(source);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /已发布论文 3 篇，实验 3 项/);
  const stale = await readFile(resolve(project, "out", "index.html"), "utf8").catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (stale) assert.equal(stale.includes("/papers/draft-only/"), false);

  const publishTime = "2030-01-05T08:00:00+08:00";
  draft = draft.replace('status: "draft"', 'status: "published"').replace(/^status: "published"$/m, '$&\npublishedAt: "' + publishTime + '"');
  await write(draftPath, draft);
  const nodes = await readJson("content/roadmap.json");
  nodes.push({ id: "foundation-4", order: 4, paperId: "issue-4", prerequisiteIds: [], goal: "独立的发布演练材料" });
  await writeJson("content/roadmap.json", nodes);
  const releases = await readJson("content/updates.json");
  const publication = { id: "issue-4-v1", type: "publication", paperId: "issue-4", version: 1, at: publishTime, summary: "周更演练" };
  releases.push(publication);
  await writeJson("content/updates.json", releases);
  result = runValidator(source);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /已发布论文 4 篇，实验 4 项/);
  assert.match(runValidator(source).stdout, /已发布论文 4 篇，实验 4 项/);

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
  assert.match(result.stderr, /draft-only.mdx/);
  if (stale) assert.equal(await readFile(resolve(project, "out", "index.html"), "utf8"), stale);
});
