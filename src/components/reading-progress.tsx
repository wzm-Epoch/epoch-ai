"use client";

import { useEffect } from "react";
import { BookOpen, Check, Circle, List } from "lucide-react";
import { markSection, useProgress } from "@/lib/progress-store";
import { sections } from "@/lib/sections.mjs";
import { parseSnapshot } from "@/lib/progress-schema.mjs";

function currentHash() {
  return sections.find(({ id }) => "#" + id === window.location.hash)?.id;
}

function rememberedSection(paperId: string) {
  try {
    const stored = localStorage.getItem("epoch-ai.progress");
    return stored ? parseSnapshot(stored).reading[paperId]?.lastSection : undefined;
  } catch {
    return undefined;
  }
}

function currentSection() {
  const above = sections.findLast(({ id }) => {
    const element = document.getElementById(id);
    return element && element.getBoundingClientRect().top < 140;
  });
  return above?.id ?? sections[0].id;
}

function SectionLinks({ paperId }: { paperId: string }) {
  const { snapshot } = useProgress();
  const reading = snapshot.reading[paperId];
  const done = sections.filter(({ id }) => reading?.readSections.includes(id)).length;
  return <>
    <ol className="toc-links">{sections.map(({ id, title }, i) => {
      const complete = reading?.readSections.includes(id);
      return <li key={id}><a href={"#" + id} aria-current={reading?.lastSection === id ? "location" : undefined}>
        <span className="toc-number">{String(i + 1).padStart(2, "0")}</span><span>{title}</span>
        {complete ? <Check size={15} aria-label="已读" /> : <Circle size={10} aria-hidden="true" />}
      </a></li>;
    })}</ol>
    <div className="toc-progress"><label>阅读进度 <strong>{done} / {sections.length}</strong><progress value={done} max={sections.length} /></label></div>
  </>;
}

export function ReadButton({ paperId, sectionId }: { paperId: string; sectionId: string }) {
  const { snapshot } = useProgress();
  const isRead = snapshot.reading[paperId]?.readSections.includes(sectionId);
  const title = sections.find(({ id }) => id === sectionId)?.title;
  return <button type="button" className="mark-read" aria-label={title + (isRead ? " 已读" : " 标为已读")}
    disabled={isRead} onClick={() => void markSection(paperId, sectionId, true)}>
    {isRead ? <Check size={15} /> : <Circle size={13} />}{isRead ? "已读" : "标为已读"}
  </button>;
}

export function ReadingProgress({ paperId }: { paperId: string }) {
  useEffect(() => {
    let last = currentHash() ?? rememberedSection(paperId) ?? sections[0].id;
    if (!sections.some(({ id }) => id === last)) last = sections[0].id;
    const remember = (id: string) => {
      if (id === last) return;
      last = id;
      void markSection(paperId, id);
    };
    const initial = requestAnimationFrame(() => {
      if (!currentHash() && last !== sections[0].id) document.getElementById(last)?.scrollIntoView({ block: "start" });
      void markSection(paperId, last);
    });
    let timer: number | undefined;
    const onScroll = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = window.setTimeout(() => remember(currentSection()), 200);
    };
    const onHash = () => {
      const hash = currentHash();
      if (!hash) return;
      if (timer !== undefined) clearTimeout(timer);
      remember(hash);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onHash);
    return () => {
      cancelAnimationFrame(initial);
      if (timer !== undefined) clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onHash);
    };
  }, [paperId]);

  return <aside className="reader-sidebar">
    <nav className="desktop-toc" aria-label="本期目录"><h2><List size={19} /> 本期目录</h2><SectionLinks paperId={paperId} /></nav>
    <details className="mobile-toc"><summary><BookOpen size={18} /> 本期目录</summary>
      <nav aria-label="本期目录"><SectionLinks paperId={paperId} /></nav>
    </details>
  </aside>;
}
