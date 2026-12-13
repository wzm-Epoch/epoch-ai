import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Download, FlaskConical } from "lucide-react";
import { Breadcrumb, PageHead } from "@/components/common";
import { BrowserExperiment } from "@/components/browser-experiment";
import { ExperimentForm } from "@/components/experiment-form";
import { StorageStatus } from "@/components/storage-status";
import { XorTraining } from "@/components/xor-training";
import { hasBrowserExperiment } from "@/lib/browser-experiments.mjs";
import { experiments, getExperiment, getPaper } from "@/lib/catalog";
import { displayTime, issueLabel } from "@/lib/presentation";

type Params = { params: Promise<{ id: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return experiments.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const item = getExperiment((await params).id);
  return item ? { title: item.title, description: item.goal } : {};
}

export default async function ExperimentPage({ params }: Params) {
  const item = getExperiment((await params).id);
  if (!item) notFound();
  const paper = getPaper(item.paperId)!;
  const basePath = process.env.NEXT_PUBLIC_EPOCH_BASE_PATH ?? "";
  const path = basePath + "/media/experiments/" + item.id + "/";
  return <>
    <Breadcrumb list="实验中心" href="/experiments/" current={item.title} />
    <PageHead title={item.title} description={item.goal} />
    <div className="detail-badges"><span><FlaskConical size={16} /> {item.type === "teaching" ? "教学实现" : "论文复现"}</span><span>{item.stack}</span><span>{item.environment}</span></div>
    <StorageStatus />
    <div className="work-layout">
      <article className="work-panel paper-prose">
        <h2>配置和运行</h2>
        <dl className="work-facts"><dt>数据</dt><dd>{item.datasetUrl ? <a href={item.datasetUrl}>{item.source}</a> : item.source}</dd>
          <dt>许可</dt><dd>{item.datasetTerms}{item.termsUrl && <> <a href={item.termsUrl}>数据目录</a></>}</dd>
          <dt>随机种子</dt><dd>{item.seed ?? "未使用随机数"}</dd><dt>配置</dt><dd>{item.config}</dd><dt>记录指标</dt><dd>{item.metrics}</dd></dl>
        {item.id === "xor" ? <XorTraining workerUrl={basePath + "/workers/xor-training.js"} /> : <BrowserExperiment id={item.id} />}
        <p>在 PowerShell 中从项目根目录执行以下命令。首次安装依赖可能需要联网。</p>
        <pre tabIndex={0}><code>{[...item.install, item.command].join("\n")}</code></pre>
        <div className="button-row"><a className="button button-secondary" href={path + "run.py"} download><Download size={17} /> 下载 Python 文件</a><a className="button button-secondary" href={path + "requirements.txt"} download>依赖清单</a></div>
        {item.fullCommand && <p>完整版 <code>{item.fullCommand}</code><span className="badge"> {item.fullStatus === "run" ? "已运行" : "待运行"}</span></p>}
        <h2>预期观察</h2><p>{item.expected}</p>
        <h2>{hasBrowserExperiment(item.id) ? "Python 基准实测" : "本机运行结果"}</h2>
        {item.run ? <>
          <p className="notice">已运行 · {displayTime(item.run.at)} · {item.run.seconds.toFixed(2)} 秒</p>
          <dl className="work-facts"><dt>环境</dt><dd>{item.run.environment}</dd><dt>命令</dt><dd><code>{item.run.command}</code></dd><dt>配置</dt><dd>{item.run.config}</dd></dl>
          <pre tabIndex={0}><code>{item.run.output}</code></pre>
        </> : <p className="notice">本机实测待运行。</p>}
        <details className="code-details"><summary>查看 Python 源码</summary><pre tabIndex={0}><code>{item.code}</code></pre></details>
        <Link className="text-link" href={"/papers/" + paper.slug + "/#python-practice"}>返回 {issueLabel(paper.issueNumber)} 的实践章节 <ArrowRight size={17} /></Link>
      </article>
      <ExperimentForm id={item.id} />
    </div>
  </>;
}
