"use client";

import { useSyncExternalStore } from "react";
import { CalendarDays } from "lucide-react";
import { scheduleStatus } from "@/lib/schedule.mjs";
import { displayTime } from "@/lib/presentation";

function subscribe(callback: () => void) {
  const id = setInterval(callback, 30_000);
  return () => clearInterval(id);
}

function currentMinute() {
  return Math.floor(Date.now() / 60_000) * 60_000;
}

export function UpdateClock({ first, latest }: { first?: string; latest?: string }) {
  const now = useSyncExternalStore(subscribe, currentMinute, () => 0);
  const { previous, next, delayed } = scheduleStatus(first ? Date.parse(first) : 0, latest ? Date.parse(latest) : 0, now);
  return <section className="schedule-panel" aria-label="更新目标">
    <span className="metric-icon violet"><CalendarDays size={25} /></span><div><h2>每周六 08:00</h2><p>北京时间{now > 0 && " · 下个更新目标 " + displayTime(new Date(next).toISOString())}</p>
      <p>{latest ? "最近实际发布 " + displayTime(latest) : "暂无实际发布记录。"}</p>
      {delayed && <p className="schedule-delay" role="status">最近一期更新已延期。原目标 {displayTime(new Date(previous).toISOString())}。</p>}
    </div>
  </section>;
}
