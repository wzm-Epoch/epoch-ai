"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Aperture, Menu } from "lucide-react";
import { navigation } from "@/lib/presentation";

function NavLinks({ close }: { close?: () => void }) {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  return navigation.map(({ href, label }) => {
    const path = href.replace(/\/$/, "") || "/";
    const active = pathname === path || (path !== "/" && pathname.startsWith(path + "/"));
    return <Link key={href} href={href} onClick={close}
      aria-current={pathname === path ? "page" : undefined} className={active ? "nav-current" : undefined}>{label}</Link>;
  });
}

export function SiteNavigation() {
  return <header className="site-header">
    <div className="header-inner">
      <Link href="/" className="brand" aria-label="EPOCH AI 首页"><span className="brand-mark"><Aperture size={20} /></span><span>EPOCH <strong>AI</strong></span></Link>
      <nav className="desktop-nav" aria-label="主导航"><NavLinks /></nav>
      <Link href="/progress/" className="header-archive"><span className="local-dot" />本地学习</Link>
      <details className="mobile-nav">
        <summary><Menu size={22} /><span className="sr-only">展开主导航</span></summary>
        <nav aria-label="移动主导航"><NavLinks close={() => document.querySelector("details.mobile-nav")?.removeAttribute("open")} /></nav>
      </details>
    </div>
  </header>;
}
