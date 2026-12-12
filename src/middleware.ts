import { defineMiddleware } from "astro:middleware";
import { toHans, toHant } from "./lib/book";
export const onRequest = defineMiddleware(async ({ url }, next) => {
  const r = await next();
  if (!r.headers.get("content-type")?.includes("text/html")) return r;
  const hant = url.pathname.split("/").includes("hant");
  const html = (await r.text()).replace(
    /<script\b[^>]*>[\s\S]*?<\/script>|https?:[^"<>\s]+|\ue010[^\ue011]*\ue011|[\u3400-\u9fff]+/gu,
    (s) => {
      if (s.startsWith("\ue010")) {
        const inner = s.slice(1, -1);
        return hant ? inner : toHans(inner);
      }
      if (s.startsWith("<") || s.startsWith("http")) return s;
      return hant ? toHant(s) : toHans(s);
    },
  );
  return new Response(html, { status: r.status, headers: r.headers });
});
