import { defineMiddleware } from "astro:middleware";
import { convert } from "./lib/book";
export const onRequest = defineMiddleware(async ({ url }, next) => {
  const r = await next();
  if (!r.headers.get("content-type")?.includes("text/html")) return r;
  const hant = url.pathname.split("/").includes("hant");
  const html = (await r.text()).replace(
    /<script\b[^>]*>[\s\S]*?<\/script>|https?:[^"<>\s]+|[\u3400-\u9fff]+/gu,
    (s) => (s.startsWith("<") || s.startsWith("http") ? s : convert(s, hant)),
  );
  return new Response(html, { status: r.status, headers: r.headers });
});
