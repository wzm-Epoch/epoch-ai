import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 45_000,
  use: { channel: "msedge", baseURL: "http://127.0.0.1:3000", trace: "retain-on-failure" },
});
