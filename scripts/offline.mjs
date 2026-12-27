import {
  readdirSync,
  readFileSync,
  writeFileSync,
  statSync,
  rmSync,
} from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
rmSync("dist/fonts/kai.ttf", { force: true });
for (const size of [192, 512])
  await sharp("public/seal.svg")
    .resize(size)
    .png()
    .toFile("dist/icon-" + size + ".png");
const hash = createHash("sha256");
const packs = Array.from({ length: 7 }, () => ({ bytes: 0, files: [] }));
for (const file of readdirSync("dist", { recursive: true }).sort()) {
  const path = file.replaceAll("\\", "/"),
    name = "dist/" + file;
  if (
    !statSync(name).isFile() ||
    [
      "fonts/kai.ttf",
      "packs.json",
      "sw.js",
      "sitemap.xml",
      "robots.txt",
    ].includes(path)
  )
    continue;
  hash.update(path).update(readFileSync(name));
  const rel = path.replace(/index\.html$/, "");
  const local = rel.replace(/^hant\//, "");
  const pack =
    packs[
      path.startsWith("images/hero")
        ? 0
        : path.startsWith("audio/")
          ? 5
          : path.startsWith("images/")
            ? path.endsWith("-sm.webp")
              ? 6
              : 4
            : local.startsWith("gua/") || path === "fonts/book.woff2"
              ? 1
              : local.startsWith("yizhuan/")
                ? 2
                : /^(history|quotes|learn|stories|scholars|wiki|practice|cards|recite|atlas|search|daily|divine)\//.test(
                      local,
                    )
                  ? 3
                  : 0
    ];
  pack.files.push("./" + rel);
  pack.bytes += statSync(name).size;
}
// Cache identity also covers packaging changes and worker behavior.
hash.update(JSON.stringify(packs)).update(readFileSync("scripts/worker.js"));
const version = hash.digest("hex").slice(0, 12);
writeFileSync("dist/packs.json", JSON.stringify({ version, packs }));
writeFileSync(
  "dist/sw.js",
  readFileSync("scripts/worker.js", "utf8").replace("VERSION", version),
);
