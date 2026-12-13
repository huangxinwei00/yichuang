import { expect, it } from "vitest";
import { change, coins, numbers, stalks } from "../../src/lib/cast";
import { book, convert, relations, byBits } from "../../src/lib/book";
import { protect, restore } from "../../src/lib/study";
it("64 unique diagrams and reversible transformations", () => {
  expect(new Set(book.map((g) => g.binary)).size).toBe(64);
  for (const g of book) {
    const [, opp, reverse] = relations(g.binary);
    expect(relations(opp.binary)[1]).toBe(g);
    expect(relations(reverse.binary)[2]).toBe(g);
  }
  expect(byBits("110111").name).toBe("履");
  expect(convert("乾為天，終日乾乾，繫辭，噬乾肉", false)).toBe(
    "乾为天，终日乾乾，系辞，噬干肉",
  );
  expect(
    convert(
      "系辞，占问，筮占，占断，火就干处，一张干纸，咬带骨干肉，正午见斗，咸感应迅速，征吉，复用来知，亢是只知进取",
      true,
    ),
  ).toBe(
    "繫辭，占問，筮占，占斷，火就乾處，一張乾紙，咬帶骨乾肉，正午見斗，咸感應迅速，征吉，復用來知，亢是只知進取",
  );
});
it("all moving counts", () => {
  for (let n = 0; n <= 6; n++) {
    const r = change(Array.from({ length: 6 }, (_, i) => (i < n ? 9 : 7)));
    expect(r.move).toHaveLength(n);
    expect(r.z).toBe("0".repeat(n) + "1".repeat(6 - n));
    expect(r.rule).toEqual([[-1], [0], [1, 0], [-1, -2], [4, 5], [5], [6]][n]);
  }
  expect(change([9, 9, 9, 9, 9, 6]).rule).toEqual([-2]);
  expect(numbers(8, 8, 6)).toEqual([8, 8, 8, 8, 8, 6]);
  expect(() => numbers(0, 1)).toThrow();
});
it("casting bounds", () => {
  for (let i = 0; i < 2000; i++) {
    expect(stalks().value).toBeOneOf([6, 7, 8, 9]);
    expect(coins().reduce((a, b) => a + b)).toBeOneOf([6, 7, 8, 9]);
  }
});
it("backup integrity", async () => {
  const text = JSON.stringify({
    v: 1,
    rows: [
      ["note:1", "私人文字"],
      ["review:1:2", 20400],
      ["interval:1:2", 4],
    ],
  });
  const cipher = await protect(text, "test");
  expect(cipher).not.toContain("私人");
  expect(await restore(cipher, "test")).toEqual(JSON.parse(text).rows);
  await expect(restore(cipher, "bad")).rejects.toThrow();
});
