"use client";

import dynamic from "next/dynamic";
import { Copy, Play, RotateCcw, Square } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { LossPoint } from "./xor-loss-chart";

const XorLossChart = dynamic(() => import("./xor-loss-chart"), {
  ssr: false,
  loading: () => <p role="status">正在绘制损失曲线…</p>,
});
const defaults = { learningRate: "1.0", epochs: "20000" };
const maxEpochs = 50_000;

type Result = {
  learningRate: number;
  epochs: number;
  history: LossPoint[];
  predictions: { inputs: [number, number]; target: number; probability: number; predicted: number }[];
  milliseconds: number;
};
type WorkerReply = { type: "complete"; result: Result } | { type: "error"; message: string };
type Status = { phase: "idle" | "running" | "done" | "error"; text: string };

const idle: Status = { phase: "idle", text: "" };
const decimal = (value: number) => value.toFixed(8);

export function XorTraining({ workerUrl }: { workerUrl: string }) {
  const workerRef = useRef<Worker | null>(null);
  const [inputs, setInputs] = useState(defaults);
  const [status, setStatus] = useState(idle);
  const [result, setResult] = useState<Result | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">("idle");
  const running = status.phase === "running";
  const correct = result?.predictions.filter(({ predicted, target }) => predicted === target).length;
  const summary = result && [
    "XOR 网页训练 · 初始权重来自 NumPy 种子 42",
    "学习率 " + result.learningRate + "，训练 " + result.epochs + " 轮",
    "最终半均方误差 " + decimal(result.history[result.history.length - 1].loss),
    "训练样本正确数 " + correct + " / " + result.predictions.length,
    ...result.predictions.map(({ inputs, target, probability, predicted }) =>
      "(" + inputs.join(", ") + ") → 预测 " + predicted + "，标签 " + target + "，概率 " + decimal(probability)),
  ].join("\n");

  useEffect(() => () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  function finish(worker: Worker) {
    if (workerRef.current !== worker) return false;
    worker.terminate();
    workerRef.current = null;
    return true;
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (workerRef.current) return;
    const learningRate = Number(inputs.learningRate);
    const epochs = Number(inputs.epochs);
    if (!Number.isFinite(learningRate) || learningRate <= 0) {
      setStatus({ phase: "error", text: "学习率须为有限正数。" });
      return;
    }
    if (!Number.isInteger(epochs) || epochs < 1 || epochs > maxEpochs) {
      setStatus({ phase: "error", text: "训练轮数须为 1 到 50000 之间的整数。" });
      return;
    }

    try {
      const worker = new Worker(workerUrl);
      workerRef.current = worker;
      setStatus({ phase: "running", text: "正在训练…" });
      setCopyStatus("idle");
      worker.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
        if (!finish(worker)) return;
        if (data.type === "complete") {
          setResult(data.result);
          setStatus({ phase: "done", text: "训练完成。" });
        } else {
          setStatus({ phase: "error", text: data.message });
        }
      };
      const fail = () => {
        if (finish(worker)) setStatus({ phase: "error", text: "无法完成网页训练，请重试。" });
      };
      worker.onerror = (error) => {
        error.preventDefault();
        fail();
      };
      worker.onmessageerror = fail;
      worker.postMessage({ learningRate, epochs });
    } catch {
      const worker = workerRef.current;
      if (worker) finish(worker);
      setStatus({ phase: "error", text: "无法启动网页训练，请重试。" });
    }
  }

  function cancel() {
    const worker = workerRef.current;
    if (worker && finish(worker)) setStatus({ phase: "idle", text: "已取消训练。" });
  }

  async function copy() {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("manual");
    }
  }

  return <section className="xor-training" id="web-training" aria-labelledby="xor-training-title">
    <h2 id="xor-training-title">网页训练</h2>
    <p>设置学习率和训练轮数，在浏览器中训练 XOR。每次使用由 NumPy 种子 42 生成的同一组初始权重。</p>
    <form onSubmit={start} noValidate>
      <fieldset className="xor-inputs" disabled={running}>
        <legend className="sr-only">XOR 训练参数</legend>
        <div>
          <label htmlFor="xor-learning-rate">学习率</label>
          <input id="xor-learning-rate" type="number" step="any" inputMode="decimal" required value={inputs.learningRate}
            onChange={(event) => setInputs({ ...inputs, learningRate: event.target.value })} />
        </div>
        <div>
          <label htmlFor="xor-epochs">训练轮数</label>
          <input id="xor-epochs" type="number" min={1} max={maxEpochs} step={1} inputMode="numeric" required value={inputs.epochs}
            onChange={(event) => setInputs({ ...inputs, epochs: event.target.value })} />
        </div>
      </fieldset>
      <div className="button-row">
        <button className="button button-primary" type="submit" disabled={running}><Play size={16} /> 运行训练</button>
        {running && <button className="button button-secondary" type="button" onClick={cancel}><Square size={15} /> 取消训练</button>}
        <button className="button button-secondary" type="button" disabled={running}
          onClick={() => { setInputs(defaults); setStatus(idle); }}><RotateCcw size={16} /> 恢复默认</button>
      </div>
      <p className={"form-feedback" + (status.phase === "error" ? " xor-error" : "")} role="status">{status.text}</p>
    </form>
    {result && <section className="xor-results" aria-labelledby="xor-results-title">
      <h3 id="xor-results-title">本次运行结果</h3>
      <dl className="work-facts">
        <dt>本次学习率</dt><dd>{result.learningRate}</dd>
        <dt>本次训练轮数</dt><dd>{result.epochs}</dd>
        <dt>初始半均方误差</dt><dd>{decimal(result.history[0].loss)}</dd>
        <dt>最终半均方误差</dt><dd>{decimal(result.history[result.history.length - 1].loss)}</dd>
        <dt>训练样本正确数</dt><dd>{correct} / {result.predictions.length}</dd>
        <dt>计算耗时</dt><dd>{result.milliseconds.toFixed(1)} ms</dd>
      </dl>
      <figure className="paper-chart" aria-label="训练损失曲线">
        <figcaption><strong>训练损失曲线</strong></figcaption>
        <XorLossChart history={result.history} />
      </figure>
      <div className="table-scroll">
        <table>
          <caption className="sr-only">四条 XOR 样本的预测</caption>
          <thead><tr><th scope="col">输入</th><th scope="col">预测为 1 的概率</th><th scope="col">预测类别</th><th scope="col">标签</th></tr></thead>
          <tbody>{result.predictions.map(({ inputs, target, probability, predicted }) => <tr key={inputs.join("-")}>
            <th scope="row">({inputs.join(", ")})</th><td>{decimal(probability)}</td><td>{predicted}</td><td>{target}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <button className="button button-secondary" type="button" onClick={copy}><Copy size={16} /> 复制本次结果</button>
      {copyStatus === "copied" && <p className="form-feedback" role="status">已复制，可粘贴到「我的运行记录」。</p>}
      {copyStatus === "manual" && <><p className="form-feedback" role="status">请选中下方摘要进行复制。</p>
        <pre tabIndex={0}>{summary}</pre></>}
    </section>}
  </section>;
}
