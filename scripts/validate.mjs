import fs from "node:fs";
import assert from "node:assert/strict";
import gua from "../data/gua.json" with { type: "json" };
import wings from "../data/wings.json" with { type: "json" };
import readings from "../data/readings.json" with { type: "json" };
assert.equal(gua.length, 64);
assert.equal(new Set(gua.map((x) => x.tr)).size, 64);
assert.equal(wings.length, 5);
assert.equal(readings.length, 64);
const translations = JSON.parse(
  fs.readFileSync("data/translations.json", "utf8"),
);
wings.forEach((w, i) => {
  assert.equal(w.paragraphs.length, translations[i].length, w.name);
  assert(translations[i].every(Boolean));
});
const comments = JSON.parse(fs.readFileSync("data/commentary.json", "utf8"));
for (const w of wings) {
  assert(w.paragraphs.length > 0 && w.source, w.name);
  assert(!w.paragraphs.join("").includes("周易/"), w.name + " 维基内链残留");
  assert(!w.paragraphs.includes("校詁版"), w.name + " 重复版本");
}
for (const [i, r] of readings.entries()) {
  for (const [c, col] of r.entries())
    assert(!col.includes("\\n"), `readings[${i}][${c}] 含双重转义换行`);
}
for (const [i, g] of gua.entries()) {
  assert.equal(g.id, i + 1);
  assert.equal(g.lines.length, i < 2 ? 7 : 6);
  assert.equal(g.lines.length, g.xiang.length);
  assert(g.tuan && g.image && g.judgment);
  assert(!g.lines.join("").includes("一作"));
  const b = [...g.tr]
    .map(
      (c) =>
        ["111", "110", "101", "100", "011", "010", "001", "000"][
          "乾兌離震巽坎艮坤".indexOf(c)
        ],
    )
    .join("");
  assert.equal(b.length, 6);
  g.lines
    .slice(0, 6)
    .forEach((s, n) =>
      assert(s.slice(0, 2).includes(b[n] === "1" ? "九" : "六"), g.name + s),
    );
  if (i < 2) assert.equal(g.wenyan.length, comments.wenyan[i].length);
  if (i < readings.length) {
    assert.equal(g.lines.length, comments.xiang[i].length);
    assert.equal(readings[i][5].split("|").length, g.lines.length);
    for (const k of ["", "a", "b"])
      for (const size of ["", "-sm"])
        assert(
          fs.existsSync(
            "public/images/" + g.slug.slice(0, 2) + k + size + ".webp",
          ),
        );
  }
}
console.log("64 卦 / 384 爻 / 2 用辞 / 64 研读稿与 192 组插画");
import { createHash } from "node:crypto";
const load = (name) =>
  JSON.parse(fs.readFileSync("data/" + name + ".json", "utf8"));
const hashes = new Set(),
  storyTexts = new Set();
const refs = load("zhengyi");
assert.equal(refs.length, 64);
for (const [i, g] of gua.entries()) {
  const ref = refs[i];
  assert.equal(ref.id, g.id);
  assert.equal(ref.section.slice(2).replace("恒", "恆"), g.name);
  assert(/^\d+$/.test(ref.revision) && ref.quote.length > 5);
  for (const k of ["", "a", "b"]) {
    const file = fs.readFileSync(
      "public/images/" + g.slug.slice(0, 2) + k + ".webp",
    );
    assert.equal(file.toString("ascii", 8, 12), "WEBP");
    hashes.add(createHash("sha256").update(file).digest("hex"));
  }
  for (const j of [6, 7]) {
    const [title, text] = readings[i][j].split("|");
    assert(title && text);
    storyTexts.add(text);
  }
  assert.equal(readings[i].length, 13);
  assert(readings[i].every(Boolean));
  assert(comments.xiang[i].every(Boolean));
}
assert.equal(hashes.size, 192);
assert.equal(storyTexts.size, 128);
const terms = load("terms");
const names = new Set(terms.map((t) => t.name));
for (const t of terms) for (const r of t.rel) assert(names.has(r), r);
for (const c of load("courses")) assert(names.has(c.term), c.term);
assert.equal(load("illustrations").length, 56);
console.log("128 篇故事正文和 192 份标准图无重复，64 条注疏记录与篇名一致");
