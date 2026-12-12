import raw from "../../data/gua.json";
import wings from "../../data/wings.json";
import * as OpenCC from "opencc-js";
export const trigrams = "乾兌離震巽坎艮坤",
  elements = "天澤火雷風水山地";
export const bits = ["111", "110", "101", "100", "011", "010", "001", "000"];
export const number = (n: number) => String(n).padStart(2, "0");
const toTW = OpenCC.Converter({ from: "cn", to: "tw" }),
  toCN = OpenCC.Converter({ from: "tw", to: "cn" });
export function convert(s: string, hant: boolean) {
  return hant
    ? toTW(s).replaceAll("系辭", "繫辭")
    : toCN(s.replaceAll("乾", "\ue000")).replaceAll("\ue000", "乾");
}
export const book = raw.map((g) => {
  const [l, u] = [...g.tr].map((c) => trigrams.indexOf(c));
  const full =
    l === u ? g.name + "為" + elements[u] : elements[u] + elements[l] + g.name;
  return {
    ...g,
    full,
    binary: bits[l] + bits[u],
    url: "gua/" + g.slug + "/",
    num: number(g.id),
    pinyin: g.slug.slice(3),
  };
});
export const byBits = (b: string) => book.find((g) => g.binary === b)!;
export function relations(b: string) {
  return [
    b.slice(1, 4) + b.slice(2, 5),
    b.replace(/[01]/g, (c) => (c === "0" ? "1" : "0")),
    [...b].reverse().join(""),
  ].map(byBits);
}
export const chapters = [
  ...["彖传上", "彖传下", "象传上", "象传下", "文言传"].map((title, i) => ({
    name: title,
    slug: ["tuan-1", "tuan-2", "xiang-1", "xiang-2", "wenyan"][i],
    blocks: book
      .slice(i % 2 ? 30 : 0, i === 4 ? 2 : i % 2 ? 64 : 30)
      .map((g) => ({
        g,
        text: i < 2 ? [g.tuan] : i < 4 ? [g.image, ...g.xiang] : g.wenyan,
      })),
    source: "",
  })),
  ...wings.map((w) => ({ ...w, blocks: [{ g: null, text: w.paragraphs }] })),
];
export const topics = [
  "初识易经",
  "认识八卦",
  "上下成卦",
  "读懂爻位",
  "精读六十四卦",
  "走近十翼",
  "实践与变化",
  "象数与义理",
];
export const sections: Record<string, string> = {
  "": "观象",
  learn: "入门教程",
  gua: "六十四卦",
  yizhuan: "十翼精读",
  stories: "古今故事",
  atlas: "易学图谱",
  daily: "每日一卦",
  search: "全站搜索",
  practice: "练习中心",
  recite: "诵读背诵",
  me: "我的书房",
  progress: "建设进度",
  wiki: "易学百科",
  scholars: "历代名家",
  divine: "起卦体验",
};
export const routes = [
  "",
  ...Object.keys(sections)
    .filter(Boolean)
    .map((x) => x + "/"),
  ...book.map((x) => x.url),
  ...chapters.map((x) => "yizhuan/" + x.slug + "/"),
];
