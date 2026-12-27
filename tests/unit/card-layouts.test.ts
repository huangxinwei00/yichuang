import { test, expect } from "vitest";
import { book } from "../../src/lib/book";
import { indexCards } from "../../src/lib/card-types";
import { layouts } from "../../src/lib/card-layouts";
test("four bijections, axes and palace positions", () => {
  const l = layouts(indexCards(book).byBits);
  expect(Object.values(l).map((x) => x.slot(3))).toEqual([3, 30, 36, 43]);
  for (const { slot, order } of Object.values(l))
    order.forEach((id, i) => expect(slot(id)).toBe(i + 1));
  expect([0, 7, 56, 63].map((i) => l.square.order[i])).toEqual([1, 11, 12, 2]);
  expect(l.palace.order.slice(0, 8)).toEqual([1, 44, 33, 12, 20, 23, 35, 14]);
  expect([0, 3, 32, 33, 34, 35, 63].map((i) => l.circle.order[i])).toEqual([
    1, 50, 2, 24, 27, 3, 43,
  ]);
  const n = (i: number) => parseInt(book[l.circle.order[i] - 1].binary, 2);
  for (let i = 0; i < 32; i++) expect(n(i) ^ n(i + 32)).toBe(63);
});
