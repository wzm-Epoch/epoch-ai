import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../out/", import.meta.url));
const host = "127.0.0.1";
const port = 3000;
const contentTypes = {
  ".html": "text/html; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".js": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".png": "image/png",
  ".ico": "image/x-icon", ".svg": "image/svg+xml", ".woff2": "font/woff2",
  ".woff": "font/woff", ".ttf": "font/ttf", ".py": "text/plain; charset=utf-8",
};

async function info(path) {
  try { return await stat(path); }
  catch (error) {
    if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
    return null;
  }
}

function sendFile(response, method, path, size, status = 200) {
  response.writeHead(status, {
    "Content-Type": contentTypes[extname(path)] ?? "application/octet-stream",
    "Content-Length": size, "X-Content-Type-Options": "nosniff",
    "Cache-Control": path.includes(sep + "_next" + sep) ? "public, max-age=31536000, immutable" : "no-cache",
  });
  if (method === "HEAD") return response.end();
  const stream = createReadStream(path);
  stream.on("error", () => response.destroy());
  stream.pipe(response);
}

const index = await info(join(root, "index.html"));
if (!index?.isFile()) {
  console.error("静态站点尚未构建。先运行 npm run build。");
  process.exit(1);
}

const server = createServer(async (request, response) => {
  response.setHeader("X-Epoch-AI", "static");
  try {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const url = new URL(request.url, "http://" + host);
    const pathname = decodeURIComponent(url.pathname);
    if (/[\x00\\]/.test(pathname)) { response.writeHead(400).end(); return; }
    let path = resolve(root, "." + pathname);
    const rel = relative(root, path);
    if (isAbsolute(rel) || rel === ".." || rel.startsWith(".." + sep)) {
      response.writeHead(403).end();
      return;
    }
    let file = await info(path);
    if (file?.isDirectory()) {
      if (!url.pathname.endsWith("/")) {
        response.writeHead(308, { Location: url.pathname + "/" + url.search }).end();
        return;
      }
      path = join(path, "index.html");
      file = await info(path);
    }
    if (file?.isFile()) {
      sendFile(response, request.method, path, file.size);
      return;
    }
    const missing = join(root, "404.html");
    const fallback = await info(missing);
    if (fallback?.isFile()) sendFile(response, request.method, missing, fallback.size, 404);
    else response.writeHead(404).end();
  } catch (error) {
    response.writeHead(error instanceof URIError ? 400 : 500).end();
  }
});
server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? "固定端口 3000 已被占用。" : error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => console.log("EPOCH AI 本地站点 http://" + host + ":" + port));
