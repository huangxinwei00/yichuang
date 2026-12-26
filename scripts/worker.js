const prefix = "guanxiang:" + self.registration.scope + ":",
  current = prefix + "VERSION:";
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(current + "0");
      const r = await fetch("./packs.json", { cache: "no-store" }),
        data = await r.clone().json();
      await c.put("./packs.json", r);
      await c.addAll(data.packs[0].files);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && !k.startsWith(current))
          await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
async function matchCurrent(req) {
  for (const k of await caches.keys())
    if (k.startsWith(current)) {
      const hit = await (
        await caches.open(k)
      ).match(req, { ignoreSearch: true });
      if (hit) return hit;
    }
  return undefined;
}
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    !e.request.url.startsWith(self.registration.scope)
  )
    return;
  const req = e.request;
  const rel = req.url.slice(self.registration.scope.length);
  const immutable = /^(_astro|fonts|images|audio)\//.test(rel);
  e.respondWith(
    (async () => {
      const cache = await caches.open(current + "runtime");
      if (immutable) {
        const hit = await matchCurrent(req);
        if (hit) {
          const range = req.headers.get("Range")?.match(/^bytes=(\d+)-(\d*)$/);
          if (range && rel.startsWith("audio/")) {
            const buf = await hit.arrayBuffer(),
              start = Number(range[1]),
              end = Math.min(
                buf.byteLength - 1,
                range[2] ? Number(range[2]) : buf.byteLength - 1,
              );
            if (start > end)
              return new Response(null, {
                status: 416,
                headers: { "Content-Range": "bytes */" + buf.byteLength },
              });
            return new Response(buf.slice(start, end + 1), {
              status: 206,
              headers: {
                "Content-Type": "audio/wav",
                "Accept-Ranges": "bytes",
                "Content-Range": `bytes ${start}-${end}/${buf.byteLength}`,
                "Content-Length": String(end - start + 1),
              },
            });
          }
          return hit;
        }
      }
      try {
        const response = await fetch(req);
        if (response.status === 200 && req.cache !== "reload")
          await cache.put(req, response.clone()).catch(() => {});
        return response;
      } catch {
        const hit = await matchCurrent(req);
        if (hit) return hit;
        // A viewport change can make the browser request the other resolution.
        if (/^images\/\d{2}[ab]?(?:-sm)?\.webp$/.test(rel)) {
          const other = rel.endsWith("-sm.webp")
            ? rel.replace("-sm.webp", ".webp")
            : rel.replace(".webp", "-sm.webp");
          const fallback = await matchCurrent(
            new Request(new URL(other, self.registration.scope)),
          );
          if (fallback) return fallback;
        }
        return new Response("离线状态，该页尚未下载。", {
          status: 503,
          headers: { "Content-Type": "text/plain;charset=utf-8" },
        });
      }
    })(),
  );
});
