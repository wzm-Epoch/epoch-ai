"use client";

import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { useProgress } from "@/lib/progress-store";

export function StorageStatus({ showArchive = true }: { showArchive?: boolean }) {
  const { state } = useProgress();
  if (state === "ready") return null;
  return <p className="notice warning" role="status"><AlertCircle size={18} />
    <span>{state === "corrupt" ? "本地档案无法解析，原始数据已保留。当前改动尚未保存。" : "浏览器暂时无法写入档案，当前改动尚未保存。"}
      {showArchive && <> <Link href="/progress/">查看备份与恢复</Link></>}
    </span>
  </p>;
}
