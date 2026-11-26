import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkMdx from "remark-mdx";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import katex from "katex";
import { sections } from "../src/lib/sections.mjs";
import { lessonDemos } from "../src/lib/lesson-demos.mjs";

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkMdx);
const sectionIds = new Set(sections.map(({ id }) => id));
const components = {
  Citation: ["refId", "locator"],
  PaperChart: ["id"],
  LessonDemo: ["id"],
  SelfCheck: [],
};

export function check(condition, file, message) {
  if (!condition) throw new Error(file + " · " + message);
}

export function unique(items, field, file) {
  check(new Set(items).size === items.length, file, field + " 有重复值");
}

export function validateQuiz(quiz, file) {
  unique(quiz.questions.map(({ id }) => id), "questions.id", file);
  for (const q of quiz.questions) {
    check(sectionIds.has(q.sectionId), file, q.id + " 引用了未知章节 " + q.sectionId);
    if (q.type === "open") continue;
    const options = q.options.map(({ id }) => id);
    unique(options, q.id + ".options", file);
    unique(q.correct, q.id + ".correct", file);
    check(q.correct.every((id) => options.includes(id)), file, q.id + ".correct 存在未知选项");
  }
}

export function validateBody(body, paper, sidecar, file, routeSections) {
  const root = parser.parse(body);
  const headings = root.children.filter((node) => node.type === "heading");
  const names = headings.filter((node) => node.depth <= 2).map((node) =>
    node.depth === 2 && node.children.length === 1 && node.children[0].value);
  check(JSON.stringify(names) === JSON.stringify(sections.map(({ title }) => title)), file, "十节的 H2 标题或顺序有误");

  let currentSection = -1;
  let quizCount = 0;
  let citations = 0;
  const renderedCharts = [];
  const renderedDemos = [];

  function visit(node) {
    const type = node.type;
    const location = node.position?.start?.line ?? "?";
    check(!["html", "mdxjsEsm", "mdxTextExpression", "mdxFlowExpression"].includes(type), file, "第 " + location + " 行含禁止的 HTML、导入或表达式");
    if (type === "mdxJsxFlowElement" || type === "mdxJsxTextElement") {
      const { name, attributes } = node;
      check(Object.hasOwn(components, name) && type === "mdxJsxFlowElement" && !node.children.length, file, "第 " + location + " 行使用了未允许的组件");
      const actual = attributes.map(({ name, value }) => typeof value === "string" && name);
      check(JSON.stringify(actual.toSorted()) === JSON.stringify(components[name].toSorted()), file, "第 " + location + " 行的组件属性无效");
      const values = Object.fromEntries(attributes.map(({ name, value }) => [name, value]));
      if (name === "Citation") {
        check(paper.references.some(({ refId }) => refId === values.refId) && values.locator.trim(), file, "引用缺少可解析的来源或定位");
        citations++;
      }
      if (name === "PaperChart") {
        check(sidecar.charts.some(({ id }) => id === values.id), file, "没有该图表的数据 " + values.id);
        renderedCharts.push(values.id);
      }
      if (name === "LessonDemo") {
        check(Object.hasOwn(lessonDemos, values.id), file, "未知的教学演示 " + values.id);
        renderedDemos.push(values.id);
      }
      if (name === "SelfCheck") {
        check(currentSection === 9, file, "自测组件须放在第十节");
        quizCount++;
      }
    }
    if (["link", "image", "definition"].includes(type)) {
      const target = node.url;
      if (target?.startsWith("/") && !target.startsWith("//")) {
        const [path, hash] = target.split("#");
        check(routeSections.has(path) && (!hash || routeSections.get(path)?.has(hash)), file, "内部链接不存在 " + target);
      } else {
        check(/^https:\/\//.test(target ?? ""), file, "链接必须使用 HTTPS 或已登记的站内路径 " + target);
      }
    }
    if (type === "math" || type === "inlineMath") {
      try {
        katex.renderToString(node.value, { displayMode: type === "math", strict: "ignore" });
      } catch (error) {
        throw new Error(file + " · 第 " + location + " 行的公式无效。 " + error.message);
      }
    }
    for (const child of node.children ?? []) visit(child);
  }

  for (const node of root.children) {
    if (node.type === "heading" && node.depth === 2) currentSection++;
    visit(node);
  }
  check(quizCount === 1, file, "第十节需要且只允许一个自测组件");
  check(citations >= 1, file, "至少提供一个带定位的原文引用");
  unique(renderedCharts, "PaperChart.id", file);
  unique(renderedDemos, "LessonDemo.id", file);
  check(renderedCharts.length === sidecar.charts.length, file, "图表数据与正文引用不一致");
}

export function splitFrontmatter(raw, file, parseYaml) {
  const match = raw.replace(/^\uFEFF/, "").match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  check(match, file, "缺少 YAML frontmatter");
  try {
    return { metadata: parseYaml(match[1]), body: match[2].trim() };
  } catch (error) {
    throw new Error(file + " · YAML 无效。 " + error.message);
  }
}
