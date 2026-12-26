import fs from "node:fs";
import { join } from "node:path";
const base = (process.env.BASE_PATH || "/").replace(/\/?$/, "/");
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((x) => x.endsWith(".html"));
let text = "";
for (const f of files) {
  const s = fs.readFileSync(join("dist", f), "utf8");
  text += s;
  for (const [, u] of s.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    const path = u.split(/[?#]/)[0];
    if (
      !path.startsWith(base) ||
      !fs.existsSync(
        join(
          "dist",
          path.slice(base.length),
          path.endsWith("/") ? "index.html" : "",
        ),
      )
    )
      throw Error(f + " → " + u);
  }
  for (const [, set] of s.matchAll(/srcset="([^"]*)"/g)) {
    for (const part of set.split(",")) {
      const u = part.trim().split(/\s+/)[0];
      if (!u.startsWith("/")) continue;
      if (
        !u.startsWith(base) ||
        !fs.existsSync(join("dist", u.slice(base.length)))
      )
        throw Error(f + " srcset → " + u);
    }
  }
}
if (text.includes("干为天")) throw Error("乾字转换错误");
if (text.includes("\ue010") || text.includes("\ue011"))
  throw Error("未剥离原文标记");
if (
  text.includes("玩其佔") ||
  text.includes("見鬥") ||
  text.includes("鴻漸於幹") ||
  text.includes("幹肉") ||
  text.includes("幹胏") ||
  text.includes("山上有澤，鹹") ||
  text.includes("澤山鹹") ||
  text.includes("鹹感") ||
  text.includes("儉德闢難") ||
  text.includes("筮佔") ||
  text.includes("佔斷") ||
  text.includes("徵吉")
)
  throw Error("繁体底本或专名被误转换");
if (text.includes("蓋取諸周易/夬。") || text.includes("盖取诸周易/夬。"))
  throw Error("维基内链残留");
console.log(files.length + " 个页面通过链接检查");
if (process.env.SITE_URL)
  fs.writeFileSync(
    "dist/sitemap.xml",
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      files
        .map(
          (f) =>
            "<url><loc>" +
            new URL(
              base + f.replaceAll("\\", "/").replace("index.html", ""),
              process.env.SITE_URL,
            ) +
            "</loc></url>",
        )
        .join("") +
      "</urlset>",
  );
if (process.env.SITE_URL) {
  const map = fs.readFileSync("dist/sitemap.xml", "utf8");
  const locations = new Set(
    [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]),
  );
  if (locations.size !== files.length) throw Error("站点地图条目数量不符");
  const absolute = (path) => new URL(base + path, process.env.SITE_URL).href;
  for (const f of files) {
    const route = f.replaceAll("\\", "/").replace(/index\.html$/, "");
    const hans = route.replace(/^hant\//, "");
    const html = fs.readFileSync(join("dist", f), "utf8");
    const canonical = absolute(route);
    if (
      !locations.has(canonical) ||
      !html.includes('rel="canonical" href="' + canonical + '"')
    )
      throw Error(f + " 规范链接与站点地图不匹配");
    for (const [lang, path] of [
      ["zh-Hans", hans],
      ["zh-Hant", "hant/" + hans],
    ]) {
      if (
        !html.includes('hreflang="' + lang + '" href="' + absolute(path) + '"')
      )
        throw Error(f + " 缺少对应的 " + lang + " 链接");
    }
  }
  console.log(files.length + " 个页面通过规范链接、简繁关联和站点地图检查");
}
