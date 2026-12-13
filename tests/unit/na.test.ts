import { it, expect } from "vitest";
import { book } from "../../src/lib/book";
import { palace, najia, plum } from "../../src/lib/na";
import { stalks, coins } from "../../src/lib/cast";
it("八宫各有八个世次，世应相隔三位", () => {
  const cells = new Set();
  for (const g of book) {
    const { p, order, host, guest } = palace(g.binary);
    cells.add([p, order].join("/"));
    expect(Math.abs(host - guest)).toBe(3);
  }
  expect(cells.size).toBe(64);
  expect(palace("000101")).toMatchObject({ p: 0, host: 4, order: 6 });
  expect(palace("111101")).toMatchObject({ p: 0, host: 3, order: 7 });
  expect(najia("111111", 0).rows.map((r) => r.pair)).toEqual([
    "甲子",
    "甲寅",
    "甲辰",
    "壬午",
    "壬申",
    "壬戌",
  ]);
  expect(najia("000000", 9).rows.map((r) => r.pair)).toEqual([
    "乙未",
    "乙巳",
    "乙卯",
    "癸丑",
    "癸亥",
    "癸酉",
  ]);
  expect(plum("111101", 2)).toMatchObject({ body: "离火", relation: "体克用" });
  expect(plum("111101", 4).relation).toBe("用克体");
});
it("三钱八种组合和大衍三变全部余数路径", () => {
  const money = [0, 0, 0, 0],
    stems = [0, 0, 0, 0];
  for (let x = 0; x < 8; x++) {
    let k = 0;
    money[coins(() => ((x >> k++) & 1) * 0.75).reduce((a, b) => a + b) - 6]++;
  }
  for (let x = 0; x < 64; x++) {
    let n = 49,
      k = 0;
    const r = stalks(() => {
      const rem = (x >> (k++ * 2)) & 3;
      const value = (rem + 0.5) / (4 * Math.floor((n - 2) / 4));
      const left = rem + 1;
      n -= 1 + left + ((n - 1 - left) % 4 || 4);
      return value;
    });
    stems[r.value - 6]++;
    let prev = 49;
    for (const [l, h, a, b, left] of r.log) {
      expect(l + h).toBe(prev);
      expect(left).toBe(prev - 1 - a - b);
      prev = left;
    }
  }
  expect(money).toEqual([1, 3, 3, 1]);
  expect(stems).toEqual([4, 20, 28, 12]);
});
it("备份拒绝重复键、越界编号与异常批注", async () => {
  const { restore } = await import("../../src/lib/study");
  for (const rows of [
    [
      ["note:1", "a"],
      ["note:1", "b"],
    ],
    [["read:65", 20260]],
    [["review:1:8", 20260]],
    [["mark:abc", "malformed"]],
    [["pref:width", "url(bad)"]],
  ])
    await expect(restore(JSON.stringify({ v: 1, rows }), "")).rejects.toThrow();
});
