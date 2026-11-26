import { copyFile, mkdir, readdir, readFile, rmdir, unlink, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";
import { paperSchema, sidecarSchema, roadmapSchema, updateSchema, experimentSchema } from "../src/lib/content-schema.mjs";
import { sections } from "../src/lib/sections.mjs";
import { check, unique, validateBody, validateQuiz, splitFrontmatter } from "./validate-content.mjs";

const root = new URL("../", import.meta.url);
const sourceFlag = process.argv.indexOf("--source-root");
const sourceRoot = sourceFlag < 0 ? root : pathToFileURL(resolve(process.argv[sourceFlag + 1]) + sep);
const file = (path) => new URL(path, root);
const source = (path) => new URL(path, sourceRoot);
const paperDir = "content/papers/";
const generated = "src/generated/";

function parsed(schema, value, path) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(path + " · " + result.error.issues.map((issue) => [
      issue.path.join("."), issue.message,
    ].join(" ")).join("；"));
  }
  return result.data;
}

async function readJson(path, schema) {
  let value;
  try {
    value = JSON.parse(await readFile(source(path), "utf8"));
  } catch (error) {
    throw new Error(path + " · " + error.message);
  }
  return schema ? parsed(schema, value, path) : value;
}

async function writeIfChanged(path, value) {
  const absolute = file(path);
  const previous = await readFile(absolute, "utf8").catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (previous !== value) await writeFile(absolute, value);
}

async function loadCatalog() {
  const [paperNames, experimentDirs, topics, roadmap, updates] = await Promise.all([
    readdir(source(paperDir)), readdir(source("experiments/"), { withFileTypes: true }),
    readJson("content/topics.json"), readJson("content/roadmap.json", roadmapSchema),
    readJson("content/updates.json", updateSchema),
  ]);
  check(topics && !Array.isArray(topics) && typeof topics === "object" && Object.entries(topics).every(([id, title]) =>
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && typeof title === "string" && title.trim()), "content/topics.json", "主题 ID 或名称无效");

  const papers = await Promise.all(paperNames.filter((name) => name.endsWith(".mdx")).map(async (name) => {
    const path = paperDir + name;
    const { metadata, body } = splitFrontmatter(await readFile(source(path), "utf8"), path, parse);
    const paper = parsed(paperSchema, metadata, path);
    check(name === paper.slug + ".mdx", path, "文件名必须与 slug 一致");
    const sidecar = await readJson(paperDir + paper.slug + ".json", sidecarSchema);
    return { paper, body, sidecar, path };
  }));
  for (const name of paperNames.filter((name) => name.endsWith(".json"))) {
    check(paperNames.includes(name.replace(/\.json$/, ".mdx")), paperDir + name, "缺少对应的 MDX");
  }
  papers.sort((a, b) => a.paper.issueNumber - b.paper.issueNumber);
  for (const key of ["paperId", "slug", "issueNumber", "quizId"]) {
    unique(papers.map(({ paper }) => paper[key]), key, paperDir);
  }
  unique(papers.flatMap(({ paper }) => paper.doi ? [paper.doi.toLowerCase()] : []), "doi", paperDir);

  const experiments = await Promise.all(experimentDirs.filter((dir) => dir.isDirectory() && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(dir.name) && dir.name !== "data").map(async (dir) => {
    const prefix = "experiments/" + dir.name + "/";
    const metadata = await readJson(prefix + "experiment.json", experimentSchema);
    check(dir.name === metadata.id && metadata.sourceFile === prefix + "run.py" &&
      metadata.requirementsFile === prefix + "requirements.txt", prefix, "实验 ID 或文件路径无效");
    const [code, requirements] = await Promise.all([
      readFile(source(metadata.sourceFile), "utf8"), readFile(source(metadata.requirementsFile), "utf8"),
    ]);
    check(code.trim() && requirements.trim(), prefix, "源代码或依赖清单为空");
    return { ...metadata, code };
  }));

  const byId = new Map(papers.map((entry) => [entry.paper.paperId, entry.paper]));
  const published = papers.filter(({ paper }) => paper.status === "published");
  const globalRoutes = new Map(["/", "/roadmap/", "/papers/", "/experiments/", "/quiz/", "/progress/", "/updates/"].map((route) => [route, null]));
  const routesFor = (includeDrafts) => {
    const routes = new Map(globalRoutes);
    for (const { paper } of includeDrafts ? papers : published) {
      routes.set("/papers/" + paper.slug + "/", new Set(sections.map(({ id }) => id)));
      routes.set("/quiz/" + paper.slug + "/", null);
      for (const id of paper.experimentIds) routes.set("/experiments/" + id + "/", null);
    }
    return routes;
  };

  for (const { paper, path, sidecar, body } of papers) {
    const { quiz, charts } = sidecar;
    for (const key of ["topicIds", "prerequisiteIds", "experimentIds"]) unique(paper[key], key, path);
    unique(paper.references.map(({ refId }) => refId), "references.refId", path);
    check(paper.references.some((ref) => ref.url === paper.sourceUrl), path, "sourceUrl 必须绑定到参考文献");
    check(paper.topicIds.every((id) => Object.hasOwn(topics, id)), path, "主题未定义");
    check(paper.prerequisiteIds.every((id) => byId.has(id) && byId.get(id).issueNumber < paper.issueNumber &&
      (paper.status === "draft" || byId.get(id).status === "published")), path, "前置期不存在、未发布或顺序不正确");
    check(paper.experimentIds.every((id) => experiments.some((ex) => ex.id === id && ex.paperId === paper.paperId)), path, "实验不存在或与论文不匹配");
    check(quiz.paperId === paper.paperId && quiz.id === paper.quizId, path, "题组与论文不匹配");
    validateQuiz(quiz, path + " · quiz");
    unique(charts.map(({ id }) => id), "charts.id", path);
    for (const chart of charts) {
      unique(chart.data.map(({ label }) => label), chart.id + ".data.label", path);
      if (chart.kind === "paper" || chart.refId) {
        check(Boolean(chart.locator?.trim()) && paper.references.some(({ refId }) => refId === chart.refId), path, chart.id + " 缺少图表来源及定位");
      }
    }
    validateBody(body, paper, sidecar, path, routesFor(paper.status === "draft"));
  }

  check(experiments.every((ex) => byId.get(ex.paperId)?.experimentIds.includes(ex.id)), "experiments/", "存在未被论文登记的实验");
  for (const key of ["id", "paperId", "order"]) unique(roadmap.map((node) => node[key]), key, "content/roadmap.json");
  const nodes = new Map(roadmap.map((node) => [node.id, node]));
  const nodesByPaper = new Map(roadmap.map((node) => [node.paperId, node]));
  for (const node of roadmap) {
    const paper = byId.get(node.paperId);
    check(paper, "content/roadmap.json", node.id + " 引用了未知论文");
    unique(node.prerequisiteIds, node.id + ".prerequisiteIds", "content/roadmap.json");
    check(node.prerequisiteIds.every((id) => nodes.get(id)?.order < node.order), "content/roadmap.json", node.id + " 前置节点缺失或顺序不正确");
    check(node.prerequisiteIds.length === paper.prerequisiteIds.length && paper.prerequisiteIds.every((id) =>
      node.prerequisiteIds.includes(nodesByPaper.get(id)?.id)), "content/roadmap.json", node.id + " 与论文前置关系不一致");
  }
  unique(updates.map(({ id }) => id), "id", "content/updates.json");
  unique(updates.map(({ paperId, version }) => paperId + ":" + version), "paperId 与 version", "content/updates.json");
  for (const update of updates) {
    check(byId.get(update.paperId)?.status === "published", "content/updates.json", update.id + " 引用了未知或未发布的论文");
  }
  for (const { paper } of published) {
    check(nodesByPaper.has(paper.paperId), "content/roadmap.json", paper.paperId + " 缺少路线节点");
    const entries = updates.filter((update) => update.paperId === paper.paperId).sort((a, b) => a.version - b.version);
    check(entries.length === paper.contentVersion && entries.every((e, i) => e.version === i + 1 &&
      (i === 0 ? e.type === "publication" && Date.parse(e.at) === Date.parse(paper.publishedAt) :
        e.type === "correction" && Date.parse(e.at) >= Date.parse(entries[i - 1].at))), "content/updates.json", paper.paperId + " 的发布或版本记录无效");
  }

  const publishedIds = new Set(published.map(({ paper }) => paper.paperId));
  return { published, topics, updates, roadmap: roadmap.filter((node) => publishedIds.has(node.paperId)).sort((a, b) => a.order - b.order),
    experiments: experiments.filter((ex) => publishedIds.has(ex.paperId)).sort((a, b) => byId.get(a.paperId).issueNumber - byId.get(b.paperId).issueNumber) };
}

async function generate({ published, topics, updates, roadmap, experiments }) {
  await mkdir(file(generated + "papers/"), { recursive: true });
  await mkdir(file("public/media/experiments/"), { recursive: true });
  const allowedSlugs = new Set(published.map(({ paper }) => paper.slug + ".mdx"));
  for (const entry of await readdir(file(generated + "papers/"), { withFileTypes: true })) {
    if (entry.isFile() && /^[a-z0-9-]+\.mdx$/.test(entry.name) && !allowedSlugs.has(entry.name)) {
      await unlink(file(generated + "papers/" + entry.name));
    }
  }
  const allowedExperiments = new Set(experiments.map(({ id }) => id));
  for (const entry of await readdir(file("public/media/experiments/"), { withFileTypes: true })) {
    if (entry.isDirectory() && /^[a-z0-9-]+$/.test(entry.name) && !allowedExperiments.has(entry.name)) {
      const folder = "public/media/experiments/" + entry.name + "/";
      for (const name of ["run.py", "requirements.txt"]) {
        await unlink(file(folder + name)).catch((error) => { if (error.code !== "ENOENT") throw error; });
      }
      await rmdir(file(folder)).catch((error) => { if (error.code !== "ENOTEMPTY") throw error; });
    }
  }
  const records = [];
  const imports = [];
  for (const { paper, body, sidecar } of published) {
    records.push({ ...paper, ...sidecar });
    imports.push("  " + JSON.stringify(paper.slug) + ": () => import(" + JSON.stringify("./papers/" + paper.slug + ".mdx") + "),");
    await writeIfChanged(generated + "papers/" + paper.slug + ".mdx", body + "\n");
  }
  for (const ex of experiments) {
    const output = "public/media/experiments/" + ex.id + "/";
    await mkdir(file(output), { recursive: true });
    for (const path of [ex.sourceFile, ex.requirementsFile]) {
      await copyFile(source(path), file(output + path.split("/").at(-1)));
    }
  }
  for (const [name, value] of Object.entries({ papers: records, topics, updates, roadmap, experiments })) {
    await writeIfChanged(generated + name + ".json", JSON.stringify(value, null, 2) + "\n");
  }
  await writeIfChanged(generated + "mdx.ts", "// Generated by scripts/prepare-content.mjs.\nexport const loadPaper = {\n" + imports.join("\n") + "\n};\n");
}

try {
  const catalog = await loadCatalog();
  if (!process.argv.includes("--check")) {
    check(sourceFlag < 0, "scripts/prepare-content.mjs", "--source-root 仅用于校验");
    await generate(catalog);
  }
  console.log("内容校验通过，已发布论文 " + catalog.published.length + " 篇，实验 " + catalog.experiments.length + " 项。");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
