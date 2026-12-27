import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
export default async function setup() {
  const dir = resolve("dist");
  const base = (process.env.BASE_PATH || "/").replace(/\/?$/, "/");
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base)) throw Error("Invalid BASE_PATH");
  const types: Record<string, string> = {
    ".html": "text/html;charset=utf-8",
    ".js": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".ttf": "font/ttf", ".woff2":"font/woff2", ".wav":"audio/wav",
  };
  const server = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(
        new URL(req.url!, "http://localhost").pathname,
      );
      if (!p.startsWith(base)) throw Error();
      p = "/" + p.slice(base.length);
      if (p.endsWith("/")) p += "index.html";
      const f = resolve(dir, "." + p);
      if (!f.startsWith(dir + sep)) throw Error();
      const buf = await readFile(f);
      res.setHeader(
        "Content-Type",
        types[extname(f)] || "application/octet-stream",
      );
      res.end(buf);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise<void>((done, fail) =>
    server.once("error", fail).listen(4328, "127.0.0.1", done),
  );
  return async () => {
    server.closeAllConnections();
    server.close();
  };
}
