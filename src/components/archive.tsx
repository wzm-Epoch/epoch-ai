"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, Download, FlaskConical, Target, Upload } from "lucide-react";
import { useProgress, restoreProgress, type Snapshot } from "@/lib/progress-store";
import { BACKUP_MAX_BYTES, parseSnapshot } from "@/lib/progress-schema.mjs";
import { sections } from "@/lib/sections.mjs";
import { displayTime, issueLabel } from "@/lib/presentation";
import type { Experiment, PaperMeta } from "@/lib/catalog";
import { experimentLabels } from "./experiment-form";
import { StorageStatus } from "./storage-status";

type PaperLink = Pick<PaperMeta, "issueNumber" | "paperId" | "slug" | "title">;
type ExperimentLink = Pick<Experiment, "id" | "title">;

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function summarize(snapshot: Snapshot) {
  return Object.keys(snapshot.reading).length + " 期阅读记录 · " + Object.keys(snapshot.experiments).length +
    " 项实验 · " + snapshot.attempts.length + " 次自测";
}

export function Archive({ papers, experiments }: { papers: PaperLink[]; experiments: ExperimentLink[] }) {
  const { snapshot, raw, state } = useProgress();
  const [replacement, setReplacement] = useState<Snapshot | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const selection = useRef(0);
  const upload = useRef<HTMLInputElement>(null);
  const attempts = [...snapshot.attempts].sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));
  const wrong = attempts.flatMap((attempt) => attempt.answers.filter((answer) => answer.correct === false)
    .map((answer) => ({ ...answer, attemptId: attempt.attemptId, paperId: attempt.paperId, submittedAt: attempt.submittedAt })));
  const paperFor = (id: string) => papers.find((paper) => paper.paperId === id);

  return <>
    <StorageStatus showArchive={false} />
    <div className="archive-grid">
      <section className="archive-panel"><h2><BookOpen size={22} /> 阅读进度</h2>
        {papers.length ? <ul className="archive-stack">{papers.map((paper) => {
          const record = snapshot.reading[paper.paperId];
          const count = sections.filter(({ id }) => record?.readSections.includes(id)).length;
          const last = sections.find(({ id }) => record?.lastSection === id);
          return <li key={paper.paperId}><div className="archive-line"><Link href={"/papers/" + paper.slug + "/" + (last ? "#" + last.id : "")}>{paper.title}</Link><span>{count}/{sections.length} 节</span></div>
            <progress value={count} max={sections.length} aria-label={paper.title + "已读进度"} />
            <small>{last ? "上次阅读 · " + last.title : "尚未开始"}</small>
            {!!count && <details className="archive-detail"><summary>查看已读章节</summary>
              <ul>{sections.filter(({ id }) => record?.readSections.includes(id)).map((section) =>
                <li key={section.id}><Link href={"/papers/" + paper.slug + "/#" + section.id}>{section.title}</Link></li>)}</ul>
            </details>}
          </li>;
        })}</ul> : <p>暂无已发布的论文。</p>}
      </section>
      <section className="archive-panel"><h2><FlaskConical size={22} /> 实验状态</h2>
        {experiments.length ? <ul className="archive-stack">{experiments.map((ex) => {
          const note = snapshot.experiments[ex.id];
          return <li key={ex.id}><div className="archive-line"><Link href={"/experiments/" + ex.id + "/"}>{ex.title}</Link><span className="badge">{experimentLabels[note?.status ?? "pending"]}</span></div>
            {note ? <><small>{displayTime(note.updatedAt)}</small>{(note.notes || note.result) && <details className="archive-detail"><summary>查看保存的实验记录</summary>
              {note.notes && <p>{note.notes}</p>}{note.result && <p>{note.result}</p>}</details>}</> :
              <small>尚无运行记录</small>}
          </li>;
        })}</ul> : <p>暂无已发布的实验。</p>}
      </section>
      <section className="archive-panel"><h2><Target size={22} /> 自测历史</h2>
        {attempts.length ? <ul className="archive-stack">{attempts.map((attempt) => {
          const paper = paperFor(attempt.paperId);
          return <li key={attempt.attemptId}><div className="archive-line">{paper ? <Link href={"/quiz/" + paper.slug + "/"}>{paper.title}</Link> : <span>{attempt.paperId}</span>}<span className="badge">{attempt.score} / {attempt.total}</span></div>
            <small>{displayTime(attempt.submittedAt)} · 题组修订 {attempt.revision}</small>
            <details className="archive-detail"><summary>查看本次作答</summary><ul>{attempt.answers.map((answer) =>
              <li key={answer.questionId}><strong>{answer.prompt}</strong><p>{answer.correct === null ? (answer.response || "开放题未填写") :
                (answer.correct ? "答对" : "答错") + " · 历史选项 ID " + (answer.selectedIds.join("、") || "无")}</p></li>)}</ul></details>
          </li>;
        })}</ul> : <p>还没有答题记录。<Link href="/quiz/">打开自测中心</Link></p>}
      </section>
      <section className="archive-panel"><h2><Target size={22} /> 错题回顾</h2>
        {wrong.length ? <ul className="archive-stack">{wrong.map((answer) => {
          const paper = paperFor(answer.paperId);
          const targetExists = sections.some(({ id }) => id === answer.sectionId);
          return <li key={answer.attemptId + "-" + answer.questionId}><strong>{answer.prompt}</strong>
            <small>{paper ? issueLabel(paper.issueNumber) + " · " : ""}{displayTime(answer.submittedAt)}</small>
            {paper && targetExists && <Link href={"/papers/" + paper.slug + "/#" + answer.sectionId}>回到原章节</Link>}
          </li>;
        })}</ul> : <p>当前档案没有错题。</p>}
      </section>
    </div>
    <section className="archive-panel backup-panel">
      <h2><Download size={22} /> 档案备份与恢复</h2><p>进度保存在当前浏览器。导出 JSON 后可在另一浏览器恢复。</p>
      <div className="button-row">
        <button type="button" className="button button-primary" onClick={() => {
          download("epoch-ai-progress.json", JSON.stringify(snapshot, null, 2)); setFeedback("已生成当前档案备份。");
        }}><Download size={17} /> 导出 JSON</button>
        <button type="button" className="button button-secondary" onClick={() => upload.current?.click()} disabled={working}><Upload size={17} /> 选择备份文件</button>
        <input ref={upload} type="file" hidden accept=".json,application/json" aria-label="选择 JSON 备份" onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          const id = ++selection.current;
          setReplacement(null); setFeedback(""); setError("");
          try {
            if (file.size > BACKUP_MAX_BYTES) throw new Error("档案超过 2 MB。");
            const imported = parseSnapshot(await file.text());
            if (selection.current === id) setReplacement(imported);
          } catch (error) {
            if (selection.current === id) setError(error instanceof Error ? error.message : "无法读取这个文件。");
          }
        }} />
        {state === "corrupt" && raw && <button type="button" className="button button-secondary" onClick={() => download("epoch-ai-original.json", raw)}>导出原始数据</button>}
      </div>
      {replacement && <div className="restore-preview" role="region" aria-label="备份预览">
        <h3>确认替换学习档案</h3><dl><dt>当前记录</dt><dd>{summarize(snapshot)}</dd><dt>待恢复记录</dt><dd>{summarize(replacement)}</dd></dl>
        <p>确认后会用备份整体替换当前档案。</p><div className="button-row">
          <button type="button" className="button button-primary" disabled={working} onClick={async () => {
            setWorking(true); setError("");
            const restored = await restoreProgress(replacement);
            setWorking(false);
            if (restored) { setReplacement(null); setFeedback("备份已恢复。"); }
            else setError("浏览器写入失败，原有档案已保留。");
          }}>确认恢复</button>
          <button type="button" className="button button-secondary" disabled={working} onClick={() => setReplacement(null)}>取消</button>
        </div>
      </div>}
      <p className="form-feedback" role="status">{feedback}</p>{error && <p className="notice warning" role="alert">{error}</p>}
    </section>
  </>;
}
