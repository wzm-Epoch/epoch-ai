import { closeSync, existsSync, openSync } from "node:fs";
import { rename, rm, unlink } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const at = (name) => fileURLToPath(new URL(name, root));
const lock = at(".epoch-build.lock");
const output = at("out");
const stage = at(".epoch-stage");
const previous = at(".epoch-previous");
let descriptor;

function run(script, env = process.env) {
  const result = spawnSync(process.execPath, [at(script), ...(script.startsWith("node_modules/") ? ["build"] : [])], {
    cwd: root, env, stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("构建步骤失败：" + script);
}

try {
  descriptor = openSync(lock, "wx");
  if (existsSync(previous) && !existsSync(output)) await rename(previous, output);
  run("scripts/prepare-content.mjs");
  run("node_modules/next/dist/bin/next", { ...process.env, EPOCH_STAGE_EXPORT: "1", NEXT_TELEMETRY_DISABLED: "1" });
  if (!existsSync(at(".epoch-stage/index.html"))) throw new Error("静态构建未生成首页。");
  if (existsSync(previous)) await rm(previous, { recursive: true, force: true });
  if (existsSync(output)) await rename(output, previous);
  try {
    await rename(stage, output);
  } catch (error) {
    if (existsSync(previous)) await rename(previous, output);
    throw error;
  }
  if (existsSync(previous)) await rm(previous, { recursive: true, force: true });
  console.log("可用静态版本已更新到 out/。");
} catch (error) {
  console.error(error.code === "EEXIST" && descriptor === undefined ? "已有构建运行，请等当前构建结束。" : error.message);
  process.exitCode = 1;
} finally {
  if (descriptor !== undefined) {
    closeSync(descriptor);
    await unlink(lock);
  }
}
