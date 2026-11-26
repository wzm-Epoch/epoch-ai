import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";

export default function NotFound() {
  return <div className="empty not-found"><span className="metric-icon violet"><BookOpen size={24} /></span>
    <p className="paper-overline">404</p><h1>没有找到这个页面</h1><p>链接可能已改变，或者这期内容尚未发布。</p>
    <Link href="/papers/" className="button button-primary"><ArrowLeft size={17} /> 返回论文库</Link>
  </div>;
}
