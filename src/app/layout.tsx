import type { Metadata } from "next";
import Link from "next/link";
import { Aperture, ArrowUpRight } from "lucide-react";
import { SiteNavigation } from "@/components/navigation";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "EPOCH AI · AI 论文研读", template: "%s · EPOCH AI" },
  description: "中文 AI 论文研读平台。精读经典论文，运行 Python 实验，复习学习笔记。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>
    <a className="skip-link" href="#main">跳到正文</a>
    <SiteNavigation />
    <main className="site-main" id="main" tabIndex={-1}>{children}</main>
    <footer className="site-footer"><div className="footer-inner">
      <Link href="/" className="brand"><Aperture size={19} />EPOCH AI</Link>
      <span>AI 论文研读 · 本地学习空间</span>
      <Link href="/updates/">更新记录 <ArrowUpRight size={14} /></Link>
    </div></footer>
  </body></html>;
}
