import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_EPOCH_BASE_PATH ?? "",
  ...(process.env.EPOCH_STAGE_EXPORT === "1" ? { distDir: ".epoch-stage" } : {}),
  trailingSlash: true,
  poweredByHeader: false,
  devIndicators: false,
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default createMDX({
  options: {
    remarkPlugins: ["remark-gfm", "remark-math"],
    rehypePlugins: [["rehype-katex", { output: "htmlAndMathml", strict: "ignore" }]],
  },
})(nextConfig);
