import Link from "next/link";
import type { MDXComponents } from "mdx/types";

export function useMDXComponents(): MDXComponents {
  return {
    a: ({ href, ...props }) => href?.startsWith("/") && !href.startsWith("//")
      ? <Link href={href} {...props} />
      : <a href={href} {...props} />,
    table: ({ children, ...props }) => (
      <div className="table-scroll" role="region" aria-label="可横向滚动的数据表" tabIndex={0}>
        <table {...props}>{children}</table>
      </div>
    ),
    pre: ({ children, ...props }) => (
      <pre {...props} tabIndex={0} aria-label="代码块">{children}</pre>
    ),
  };
}
