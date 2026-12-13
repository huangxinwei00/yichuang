import { library } from "./library";
import raw from "../../data/gua.json";
import wings from "../../data/wings.json";
import * as OpenCC from "opencc-js";
export const trigrams = "乾兌離震巽坎艮坤",
  elements = "天澤火雷風水山地";
export const bits = ["111", "110", "101", "100", "011", "010", "001", "000"];
export const number = (n: number) => String(n).padStart(2, "0");
const toTW = OpenCC.Converter({ from: "cn", to: "tw" }),
  toCN = OpenCC.Converter({ from: "tw", to: "cn" });
const hantFixes: [string, string][] = [
  ["見鬥", "見斗"],
  ["鴻漸於幹", "鴻漸於干"],
  ["玩其佔", "玩其占"],
  ["系辭", "繫辭"],
  ["佔問", "占問"],
  ["佔筮", "占筮"],
  ["佔卜", "占卜"],
  ["變佔", "變占"],
  ["佔卦", "占卦"],
  ["佔法", "占法"],
  ["佔斷", "占斷"],
  ["筮佔", "筮占"],
  ["叫佔", "叫占"],
  ["重佔", "重占"],
  ["未佔", "未占"],
  ["火就幹處", "火就乾處"],
  ["幹紙", "乾紙"],
  ["幹肉", "乾肉"],
  ["幹胏", "乾胏"],
  ["隻知", "只知"],
  ["沒有隻把", "沒有只把"],
  ["一隻只放", "一隻隻放"],
  ["鹹", "咸"],
  ["複用來", "復用來"],
  ["系在叢生", "繫在叢生"],
  ["系在金屬", "繫在金屬"],
  ["以系在根深", "以繫在根深"],
  ["徵吉", "征吉"],
  ["出徵", "出征"],
  ["不克徵", "不克征"],
  ["徵鬼方", "征鬼方"],
  ["“徵”和“貞”", "“征”和“貞”"],
];
export function toHans(s: string) {
  return toCN(
    s
      .replaceAll("乾胏", "\ue001")
      .replaceAll("乾肉", "\ue002")
      .replaceAll("乾", "\ue000"),
  )
    .replaceAll("\ue000", "乾")
    .replaceAll("\ue001", "干胏")
    .replaceAll("\ue002", "干肉");
}
export function toHant(s: string) {
  let out = toTW(s);
  for (const [a, b] of hantFixes) out = out.replaceAll(a, b);
  return out;
}
export function convert(s: string, hant: boolean) {
  return hant ? toHant(s) : toHans(s);
}
export const keep = (s: string) => (s ? "\ue010" + s + "\ue011" : "");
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
  ...["彖傳上", "彖傳下", "象傳上", "象傳下", "文言傳"].map((title, i) => ({
    name: title,
    slug: ["tuan-1", "tuan-2", "xiang-1", "xiang-2", "wenyan"][i],
    blocks: book
      .slice(i % 2 ? 30 : 0, i === 4 ? 2 : i % 2 ? 64 : 30)
      .map((g) => ({
        g,
        text: i < 2 ? [g.tuan] : i < 4 ? [g.image, ...g.xiang] : g.wenyan,
      })),
    source: "https://zh.wikisource.org/zh-hant/周易",
    variants: [] as string[],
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
  history: "易学历史",
  quotes: "经典名句",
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
  ...library.map((x) => x.url),
  ...book.map((x) => x.url),
  ...chapters.map((x) => "yizhuan/" + x.slug + "/"),
];
