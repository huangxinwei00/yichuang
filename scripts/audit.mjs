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
      if (!u.startsWith(base) || !fs.existsSync(join("dist", u.slice(base.length))))
        throw Error(f + " srcset → " + u);
    }
  }
}
if (text.includes("干为天")) throw Error("乾字转换错误");
if (text.includes("\ue010") || text.includes("\ue011"))
  throw Error("未剥离原文标记");
if (text.includes("玩其佔") || text.includes("日中見鬥") || text.includes("鴻漸於幹"))
  throw Error("繁体底本被误转换");
if (
  text.includes("蓋取諸周易/夬。") ||
  text.includes("盖取诸周易/夬。")
)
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
