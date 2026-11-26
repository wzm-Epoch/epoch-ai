"use client";

import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import type { PaperMeta } from "@/lib/catalog";
import { PaperCard } from "./common";

export function PaperFilters({ papers, topics }: { papers: PaperMeta[]; topics: Record<string, string> }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const normalized = query.trim().toLowerCase();
  const matches = papers.filter((p) => (!normalized || (p.title + " " + p.englishTitle + " " + p.authors.join(" ")).toLowerCase().includes(normalized)) &&
    (!topic || p.topicIds.includes(topic)) && (!difficulty || p.difficulty === Number(difficulty)));
  return <>
    <div className="filter-bar">
      <label className="search-input"><Search size={19} /><span className="sr-only">搜索论文</span><input type="search" placeholder="搜索论文标题或作者" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <div className="filter-selects"><SlidersHorizontal size={18} aria-hidden="true" />
        <label><span className="sr-only">按主题筛选</span><select value={topic} onChange={(event) => setTopic(event.target.value)}><option value="">全部主题</option>{Object.entries(topics).map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>
        <label><span className="sr-only">按难度筛选</span><select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="">全部难度</option>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>难度 {value}/5</option>)}</select></label>
      </div>
    </div>
    <p className="results-info" role="status">共 {matches.length} 篇论文</p>
    {matches.length ? <div className="paper-grid">{matches.map((paper) => <PaperCard key={paper.paperId} paper={paper} topics={topics} />)}</div> :
      <div className="empty"><h2>没有符合条件的论文</h2><button className="button button-secondary" onClick={() => { setQuery(""); setTopic(""); setDifficulty(""); }}>清除筛选</button></div>}
  </>;
}
