import { test, expect } from "vitest";
import { derive, relatedBits } from "../../src/lib/card-core";
import { book, relations } from "../../src/lib/book";
test("four relations and 4096 changes", () => {
  expect(relations("100010").map((c) => c.id)).toEqual([23, 50, 4]);
  expect(derive("100010", "change", "100000").result).toBe("000010");
  expect(relatedBits("101010").slice(1)).toEqual(["010101", "010101"]);
  expect(new Set(book.map((c) => derive(c.binary, "inner").result)).size).toBe(
    16,
  );
  for (const { binary: b } of book) {
    expect(derive(b, "inner").result).toBe(b.slice(1, 4) + b.slice(2, 5));
    for (const kind of ["opposite", "reverse"] as const)
      expect(derive(derive(b, kind).result, kind).result).toBe(b);
    for (let i = 0; i < 64; i++)
      expect(derive(b, "change", i.toString(2).padStart(6, "0")).result).toBe(
        (parseInt(b, 2) ^ i).toString(2).padStart(6, "0"),
      );
  }
});
