// Static HTTP server with CORS headers on all Open Agentic Web public files (§3.3)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const rootArg = args.find((a) => !a.startsWith("--")) || "dist";
const portIdx = args.indexOf("--port");
const port = portIdx >= 0 ? Number(args[portIdx + 1]) || 4173 : 4173;
const rootDir = path.resolve(process.cwd(), rootArg);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".hocon": "application/hocon; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".map": "application/json; charset=utf-8"
};

export function startStaticCorsServer(dir = rootDir, listenPort = port) {
  const server = http.createServer((req, res) => {
    const method = req.method || "GET";
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Origin");

    if (method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqUrl = new URL(req.url || "/", `http://localhost:${listenPort}`);
    let relPath = decodeURIComponent(reqUrl.pathname);
    if (relPath.endsWith("/")) relPath += "index.html";

    const safePath = path.normalize(path.join(dir, relPath));
    if (!safePath.startsWith(dir)) {
      res.writeHead(403, { "Content-Type": "text/plain" });
      res.end("Forbidden");
      return;
    }

    let targetFile = safePath;
    if (fs.existsSync(targetFile) && fs.statSync(targetFile).isDirectory()) {
      targetFile = path.join(targetFile, "index.html");
    }

    if (!fs.existsSync(targetFile)) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }

    const ext = path.extname(targetFile).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    if (method === "HEAD") {
      res.end();
      return;
    }
    fs.createReadStream(targetFile).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(listenPort, "127.0.0.1", () => {
      resolve(server);
    });
  });
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  startStaticCorsServer(rootDir, port).then(() => {
    console.log(`ReliefMesh CORS Static Server listening on http://127.0.0.1:${port} (serving ${rootDir})`);
  });
}
