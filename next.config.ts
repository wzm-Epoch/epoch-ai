import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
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
