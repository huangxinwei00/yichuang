const prefix = "guanxiang:" + self.registration.scope + ":",
  current = prefix + "VERSION:";
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(current + "cache");
      const r = await fetch("./packs.json", { cache: "no-store" }),
        data = await r.clone().json();
      await c.put("./packs.json", r);
      await c.addAll(data.packs[0].files);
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
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    !e.request.url.startsWith(self.registration.scope)
  )
    return;
  e.respondWith(
    (async () => {
      const req = e.request;
      const cache = await caches.open(current + "cache");
      try {
        const response = await fetch(req);
        if (response.ok) await cache.put(req, response.clone()).catch(() => {});
        return response;
      } catch {
        for (const k of await caches.keys())
          if (k.startsWith(current)) {
            const hit = await (
              await caches.open(k)
            ).match(req, { ignoreSearch: true });
            if (hit) return hit;
          }
        return new Response("离线状态，该页尚未下载。", {
          status: 503,
          headers: { "Content-Type": "text/plain;charset=utf-8" },
        });
      }
    })(),
  );
});
