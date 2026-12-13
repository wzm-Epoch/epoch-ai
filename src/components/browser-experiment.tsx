"use client";

import { useState, type FormEvent } from "react";
import { Copy, Play, RotateCcw } from "lucide-react";
import { getBrowserExperiment } from "@/lib/browser-experiments.mjs";

export function BrowserExperiment({ id }: { id: string }) {
  const experiment = getBrowserExperiment(id);
  if (!experiment) return null;
  return <ExperimentRunner key={id} experiment={experiment} />;
}

function ExperimentRunner({ experiment }: { experiment: NonNullable<ReturnType<typeof getBrowserExperiment>> }) {
  const { controls, description } = experiment;
  const defaults = controls.map(({ initial }) => String(initial));
  const [inputs, setInputs] = useState(defaults);
  const [result, setResult] = useState<{ parameters: string[]; rows: string[][] } | null>(null);
  const [status, setStatus] = useState("");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">("idle");

  function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setResult({ parameters: [...inputs], rows: experiment.run(inputs.map(Number)) });
      setCopyStatus("idle");
      setStatus("运行完成。");
    } catch {
      setStatus("运行失败，请检查参数后重试。");
    }
  }

  const summary = result && [
    "网页实验 · " + description,
    ...controls.map(({ label }, index) => label + " " + result.parameters[index]),
    ...result.rows.map(([label, value]) => label + " " + value),
  ].join("\n");

  async function copy() {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("manual");
    }
  }

  return <section className="xor-training" id="web-experiment" aria-labelledby="web-experiment-title">
    <h2 id="web-experiment-title">网页实验</h2>
    <p>{description}</p>
    <form onSubmit={run}>
      <fieldset className="xor-inputs">
        <legend className="sr-only">本次实验参数</legend>
        {controls.map(({ label, min, max, step }, index) => <div key={label}>
          <label htmlFor={"experiment-input-" + index}>{label}</label>
          <input id={"experiment-input-" + index} type="number" required min={min} max={max} step={step}
            value={inputs[index]} onChange={(event) => {
              const value = event.currentTarget.value;
              setInputs((current) => current.map((input, i) => i === index ? value : input));
            }} />
        </div>)}
      </fieldset>
      <div className="button-row">
        <button className="button button-primary" type="submit"><Play size={16} /> 运行实验</button>
        <button className="button button-secondary" type="button"
          onClick={() => { setInputs(defaults); setStatus(""); }}><RotateCcw size={16} /> 恢复默认</button>
      </div>
      <p className="form-feedback" role="status">{status}</p>
    </form>
    {result && <section className="xor-results" aria-labelledby="web-experiment-results">
      <h3 id="web-experiment-results">本次运行结果</h3>
      <dl className="work-facts" aria-label="运行参数">
        {controls.map(({ label }, index) => <div className="web-experiment-fact" key={label}>
          <dt>{label}</dt><dd>{result.parameters[index]}</dd>
        </div>)}
      </dl>
      <dl className="work-facts" aria-label="计算结果">
        {result.rows.map(([label, value]) => <div className="web-experiment-fact" key={label}>
          <dt>{label}</dt><dd>{value}</dd>
        </div>)}
      </dl>
      <button className="button button-secondary" type="button" onClick={copy}><Copy size={16} /> 复制本次结果</button>
      {copyStatus === "copied" && <p role="status">已复制，可粘贴到「我的运行记录」。</p>}
      {copyStatus === "manual" && <><p role="status">请选中下方摘要进行复制。</p><pre tabIndex={0}>{summary}</pre></>}
    </section>}
  </section>;
}
