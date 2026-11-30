import Link from "next/link";
import { BookOpen, ArrowRight, ArrowUpRight, FlaskConical, Target, Library, Route, History } from "lucide-react";
import { listPaperMetadata, topicLabels, updates } from "@/lib/catalog";
import { displayDate } from "@/lib/presentation";
import { ArrowLink, PaperCard } from "@/components/common";
import { ContinueLearning, HomeProgress } from "@/components/home-progress";
import { HeroDiagram } from "@/components/hero-diagram";

const steps = [
  { icon: Route, name: "学习路线", description: "按先修关系安排阅读", href: "/roadmap/" },
  { icon: FlaskConical, name: "实验中心", description: "运行 Python 并记录结果", href: "/experiments/" },
  { icon: Target, name: "自测中心", description: "检验理解并订正错题", href: "/quiz/" },
  { icon: History, name: "更新记录", description: "查看新增论文与修订", href: "/updates/" },
];

export default function Home() {
  const allPapers = listPaperMetadata();
  const latestUpdate = updates.find((entry) => entry.type === "publication");
  const latest = allPapers.find((paper) => paper.paperId === latestUpdate?.paperId);
  const cards = allPapers.slice(0, 3);
  return <>
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <span className="hero-tag"><BookOpen size={16} /> AI 论文研读空间</span>
        <h1 id="hero-title">读懂 AI 的<br /><em>经典论文。</em></h1>
        <p>从机器学习基础到卷积神经网络。沿着论文、Python 实验和自测，建立自己的 AI 学习路线。</p>
        <ContinueLearning papers={allPapers.map(({ paperId, slug, title, issueNumber, experimentIds }) => ({ paperId, slug, title, issueNumber, experimentIds }))} />
      </div>
      <HeroDiagram latest={latest} />
    </section>
    <section className="home-section" aria-labelledby="today-title">
      <div className="section-head"><div><h2 id="today-title">学习概况</h2></div><ArrowLink href="/progress/">查看学习档案</ArrowLink></div>
      <HomeProgress papers={allPapers.map(({ paperId, slug, title, issueNumber, experimentIds }) => ({ paperId, slug, title, issueNumber, experimentIds }))} />
    </section>
    <section className="home-section" aria-labelledby="papers-title">
      <div className="section-head"><div><h2 id="papers-title">论文研读</h2><p>沿基础篇的先修顺序开始阅读。</p></div><ArrowLink href="/papers/">浏览论文库</ArrowLink></div>
      {cards.length ? <div className="paper-grid">{cards.map((paper) => <PaperCard key={paper.paperId} paper={paper} topics={topicLabels} />)}</div> : <p className="empty">暂时没有已发布的论文。</p>}
    </section>
    <section className="home-section resource-panel" aria-label="学习工具">
      <div className="resource-heading"><span className="metric-icon violet"><Library size={22} /></span><div><h2>学习工作台</h2><p>{latest?.publishedAt ? "最近发布于 " + displayDate(latest.publishedAt) : "每周研读计划"}</p></div></div>
      <div className="resource-grid">{steps.map(({ icon: Icon, name, description, href }) => <Link key={href} href={href}><Icon size={22} /><span><strong>{name}</strong><small>{description}</small></span><ArrowUpRight size={15} /></Link>)}</div>
      <Link href="/roadmap/" className="resource-mobile-link">打开学习路线 <ArrowRight size={16}/></Link>
    </section>
  </>;
}
