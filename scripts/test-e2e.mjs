import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const require = createRequire(import.meta.url);
const address = "http://127.0.0.1:3000/";
const probe = () => fetch(address, { signal: AbortSignal.timeout(2000) }).catch(() => null);
let server;
let runner;

function stop(child) {
  if (child && child.exitCode === null && child.signalCode === null) child.kill();
}

try {
  let response = await probe();
  if (!response) {
    server = spawn(process.execPath, [fileURLToPath(new URL("scripts/serve.mjs", root))], { cwd: root, stdio: "inherit" });
    for (let i = 0; i < 40 && server.exitCode === null; i++) {
      response = await probe();
      if (response) break;
      await setTimeout(100);
    }
  }
  if (!response?.ok || response.headers.get("x-epoch-ai") !== "static") {
    throw new Error("端口 3000 需要运行 EPOCH AI 静态站点，请检查占用状态和 out/ 构建结果。");
  }
  await response.body?.cancel();

  runner = spawn(process.execPath, [require.resolve("@playwright/test/cli"), "test", ...process.argv.slice(2)], {
    cwd: root, stdio: "inherit",
  });
  const [status] = await once(runner, "exit");
  process.exitCode = status ?? 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  stop(runner);
  stop(server);
}
