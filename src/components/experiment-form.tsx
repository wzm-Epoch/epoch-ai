"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { saveExperiment, useProgress, type ExperimentNote } from "@/lib/progress-store";

export type ExperimentState = ExperimentNote["status"];
export const experimentLabels = { pending: "待运行", running: "进行中", done: "已完成" };
const defaults = { status: "pending", notes: "", result: "" } as const;

export function ExperimentForm({ id }: { id: string }) {
  const { snapshot } = useProgress();
  const [draft, setDraft] = useState<Omit<ExperimentNote, "updatedAt"> | null>(null);
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const row = draft ?? snapshot.experiments[id] ?? defaults;

  function update<K extends keyof typeof defaults>(key: K, value: (typeof row)[K]) {
    setDraft({ status: row.status, notes: row.notes, result: row.result, [key]: value });
    setFeedback("");
  }

  return <form className="form-panel" onSubmit={async (event) => {
    event.preventDefault();
    setSaving(true);
    const saved = await saveExperiment(id, { status: row.status, notes: row.notes, result: row.result });
    setSaving(false);
    setDraft(null);
    setFeedback(saved ? "实验记录已保存到学习档案。" : "记录已保留在当前页面，浏览器尚未保存。");
  }}>
    <div className="section-head"><div><h2>我的运行记录</h2><p>保存本机运行状态、观察和指标。</p></div></div>
    <label>运行状态<select value={row.status} onChange={(event) => update("status", event.target.value as ExperimentState)} disabled={saving}>
      {Object.entries(experimentLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
    </select></label>
    <label>观察笔记<textarea rows={4} maxLength={5000} value={row.notes} onChange={(event) => update("notes", event.target.value)} disabled={saving} placeholder="记录模型变化、疑问和对照实验。" /></label>
    <label>实际结果<textarea rows={4} maxLength={5000} value={row.result} onChange={(event) => update("result", event.target.value)} disabled={saving} placeholder="粘贴输出或填写指标。" /></label>
    <button className="button button-primary" type="submit" disabled={saving}><Save size={17} /> 保存实验记录</button>
    <p className="form-feedback" role="status">{feedback}</p>
  </form>;
}
