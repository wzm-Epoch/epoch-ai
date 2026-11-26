"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { convolutionInput, lessonDemos } from "@/lib/lesson-demos.mjs";

type DemoId = keyof typeof lessonDemos;

export function LessonDemo({ id }: { id: DemoId }) {
  const demo = lessonDemos[id];
  const initial = demo.controls.map(({ initial }) => initial);
  const [values, setValues] = useState(initial);
  const heading = "lesson-demo-" + id;
  const results = demo.run(values);

  return <section className="lesson-demo" aria-labelledby={heading}>
    <div className="lesson-demo-heading">
      <div><p className="lesson-demo-label">交互演示 · 教学示例</p><h4 id={heading}>{demo.title}</h4></div>
      <button className="button button-secondary" type="button" onClick={() => setValues(initial)}><RotateCcw size={15} /> 重置</button>
    </div>
    <p>{demo.description}</p>
    <div className="lesson-demo-controls">{demo.controls.map(({ name, min, max, step }, index) =>
      <label key={name}>
        <span>{name} <span className="lesson-demo-value" aria-hidden="true">{values[index]}</span></span>
        <input type="range" min={min} max={max} step={step} value={values[index]}
          onChange={(event) => {
            const next = event.currentTarget.valueAsNumber;
            setValues((current) => current.map((value, i) => i === index ? next : value));
          }} />
      </label>)}</div>
    {id === "kernel-window" && <div className="lesson-demo-grid" aria-hidden="true">
      {convolutionInput.flatMap((row, r) => row.map((value, c) => {
        const inWindow = r >= values[0] - 1 && r <= values[0] && c >= values[1] - 1 && c <= values[1];
        return <span key={r + "-" + c} className={inWindow ? "selected" : undefined}>{value}</span>;
      }))}
    </div>}
    <dl className="lesson-demo-results" aria-live="polite" aria-atomic="true">
      {results.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </section>;
}
