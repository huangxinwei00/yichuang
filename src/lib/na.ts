import { tri } from "./cast";
const signs = "子丑寅卯辰巳午未申酉戌亥",
  stems = "甲乙丙丁戊己庚辛壬癸";
const element = "木火土金水",
  trigram = "乾兑离震巽坎艮坤",
  attributes = "金金火木木水土土";
const celestial = [
  "甲壬",
  "丁丁",
  "己己",
  "庚庚",
  "辛辛",
  "戊戊",
  "丙丙",
  "乙癸",
];
const initial = [0, 5, 3, 0, 1, 2, 4, 7];
const masks = [
  "000000",
  "100000",
  "110000",
  "111000",
  "111100",
  "111110",
  "111010",
  "000010",
];
export function palace(b: string) {
  for (const [p, base] of tri.entries()) {
    const order = masks.findIndex((mask) =>
      [...mask].every((c, i) =>
        c === "0" ? b[i] === base[i % 3] : b[i] !== base[i % 3],
      ),
    );
    if (order >= 0) {
      const host = [6, 1, 2, 3, 4, 5, 4, 3][order];
      return { p, order, host, guest: ((host + 2) % 6) + 1 };
    }
  }
  throw Error("invalid hexagram");
}
export function najia(b: string, gan: number) {
  const { p, order, host, guest } = palace(b),
    e = attributes[p],
    offset = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5][gan];
  const rows = [...b].map((_, i) => {
    const side = i < 3 ? 0 : 1,
      j = tri.indexOf(b.slice(3 * side, 3 * side + 3));
    const branch =
      (initial[j] + ([0, 3, 5, 6].includes(j) ? 2 : -2) * i + 12) % 12;
    const phase = "水土木木土火火土金金土水"[branch];
    const kin = ["兄弟", "子孙", "妻财", "官鬼", "父母"][
      (element.indexOf(phase) - element.indexOf(e) + 5) % 5
    ];
    return {
      line: i + 1,
      position: i + 1 === host ? "世" : i + 1 === guest ? "应" : "",
      pair: celestial[j][side] + signs[branch],
      phase,
      kin,
      spirit: ["青龙", "朱雀", "勾陈", "螣蛇", "白虎", "玄武"][
        (offset + i) % 6
      ],
    };
  });
  return {
    name: trigram[p] + "宫",
    e,
    order: ["本宫", "一世", "二世", "三世", "四世", "五世", "游魂", "归魂"][
      order
    ],
    stem: stems[gan],
    rows,
  };
}
export function plum(b: string, m: number) {
  const parts = [b.slice(0, 3), b.slice(3)].map((x) => tri.indexOf(x));
  const [body, use] = m >= 3 ? parts : parts.reverse();
  const a = attributes[body],
    z = attributes[use];
  return {
    body: trigram[body] + a,
    use: trigram[use] + z,
    relation: ["体用比和", "体生用", "体克用", "用克体", "用生体"][
      (element.indexOf(z) - element.indexOf(a) + 5) % 5
    ],
  };
}
export function diagram(b: string, highlight: number[] = []) {
  return (
    '<svg width="94" height="90" role="img" aria-label="' +
    b +
    '" viewBox="0 0 94 90">' +
    [...b]
      .map(
        (x, i) =>
          '<path fill="' +
          (highlight.includes(i) ? "var(--red)" : "currentColor") +
          '" transform="translate(0 ' +
          (78 - 15 * i) +
          ')" d="' +
          (x === "1" ? "M2 0h90v9H2z" : "M2 0h39v9H2ZM53 0h39v9H53z") +
          '"/>',
      )
      .join("") +
    "</svg>"
  );
}
