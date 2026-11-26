"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ClipboardCheck, RotateCcw } from "lucide-react";
import type { Quiz } from "@/lib/catalog";
import { saveAttempt, type Attempt } from "@/lib/progress-store";
import { scoreQuiz } from "@/lib/scoring.mjs";

export function QuizForm({ quiz, slug, answers }: { quiz: Quiz; slug: string; answers: ReactNode[] }) {
  const [values, setValues] = useState<Record<string, string | string[]>>({});
  const [result, setResult] = useState<{ attempt: Attempt; saved: boolean } | null>(null);
  const [status, setStatus] = useState("");
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const firstQuestion = useRef<HTMLFieldSetElement>(null);
  const change = (id: string, value: string | string[]) => setValues((previous) => ({ ...previous, [id]: value }));

  return <form className="quiz-form" onSubmit={async (event) => {
    event.preventDefault();
    if (submitting.current || result) return;
    const missing = quiz.questions.find((q) => q.type !== "open" && !(values[q.id]?.length));
    if (missing) {
      setStatus("请为每道客观题至少选择一个答案。");
      document.getElementById("question-" + missing.id)?.querySelector("input")?.focus();
      return;
    }
    submitting.current = true;
    setBusy(true);
    setStatus("");
    const attempt = { attemptId: crypto.randomUUID(), paperId: quiz.paperId, quizId: quiz.id,
      revision: quiz.revision, submittedAt: new Date().toISOString(), ...scoreQuiz(quiz, values) };
    const saved = await saveAttempt(attempt);
    setResult({ attempt, saved });
    setBusy(false);
    submitting.current = false;
    requestAnimationFrame(() => resultRef.current?.focus());
  }}>
    {result && <div className="quiz-result" tabIndex={-1} ref={resultRef} role="status">
      <span className="metric-icon violet"><ClipboardCheck size={24} /></span><div><h2>客观题得分 {result.attempt.score} / {result.attempt.total}</h2>
      <p>{result.saved ? "本次提交已保存。可以查看解析并回到原章节。" : "本次提交尚未持久保存，解析仍可查看。"}</p></div>
      <Link className="button button-secondary" href="/progress/">打开学习档案</Link>
    </div>}
    {quiz.questions.map((q, i) => {
      const graded = result?.attempt.answers.find(({ questionId }) => questionId === q.id);
      return <fieldset key={q.id} id={"question-" + q.id} className="question-card" ref={i === 0 ? firstQuestion : undefined} tabIndex={-1}>
        <legend><span>{String(i + 1).padStart(2, "0")}</span> {q.prompt}</legend>
        <p className="question-type">{q.type === "single" ? "单选题" : q.type === "multiple" ? "多选题 · 完全匹配计分" : "开放题 · 自检"}</p>
        {q.type === "open" ? <label><span className="sr-only">我的回答</span><textarea rows={3} maxLength={5000} value={typeof values[q.id] === "string" ? values[q.id] : ""}
          onChange={(event) => change(q.id, event.target.value)} disabled={Boolean(result) || busy} placeholder="写下你的推理或观察（选填）" /></label> :
          <div className="options">{q.options.map(({ id, label }) => {
            const selected = values[q.id] ?? [];
            return <label key={id} className="option"><input type={q.type === "single" ? "radio" : "checkbox"} name={q.id}
              checked={selected.includes(id)} disabled={Boolean(result) || busy}
              onChange={(event) => change(q.id, q.type === "single" ? [id] :
                event.target.checked ? [...selected, id] : Array.from(selected).filter((value) => value !== id))} />{label}</label>;
          })}</div>}
        {graded && <div className="answer-result">
          <p><strong>{graded.correct === null ? "参考答案" : graded.correct ? "回答正确" : "答错了"}</strong></p>
          {answers[i]}<Link href={"/papers/" + slug + "/#" + q.sectionId}>回读相关章节</Link>
        </div>}
      </fieldset>;
    })}
    <div className="button-row">
      {result ? <button type="button" className="button button-secondary" onClick={() => {
        setValues({}); setResult(null); setStatus("");
        requestAnimationFrame(() => firstQuestion.current?.focus());
      }}><RotateCcw size={17} /> 再做一次</button> :
        <button className="button button-primary" type="submit" disabled={busy}><ClipboardCheck size={17} /> 提交自测</button>}
    </div>
    <p className="form-feedback" role="alert">{status}</p>
  </form>;
}
