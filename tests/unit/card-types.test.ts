import { test, expect } from "vitest";
import { book } from "../../src/lib/book";
import {
  indexCards,
  validateTask,
  validateAttempt,
  type Attempt,
} from "../../src/lib/card-types";
import { anchors } from "./card-fixtures";
test("attempts reject invalid IDs, clocks and inconsistent hints", () => {
  const a: Attempt = {
    runId: "one",
    index: 0,
    day: 1,
    submittedAt: 100,
    task: { kind: "figure", baseId: 3 },
    choice: 3,
    assisted: false,
    result: "independent",
    source: "practice",
    difficulty: "independent",
  };
  expect(validateAttempt(a)).toEqual(a);
  for (const patch of [
    { choice: 0 },
    { index: -1 },
    { submittedAt: NaN },
    { assisted: true },
    { runId: " " },
  ])
    expect(() => validateAttempt({ ...a, ...patch })).toThrow();
});
test("stable IDs and strict keys", () => {
  const { ids } = indexCards(book);
  for (const [id, b] of anchors) expect(ids.get(id)?.binary).toBe(b);
  expect(() => indexCards(book.slice(1))).toThrow();
  for (const patch of [
    { id: 2 },
    { binary: "00000" },
    { binary: book[1].binary },
    { url: book[1].url },
  ])
    expect(() =>
      indexCards([{ ...book[0], ...patch }, ...book.slice(1)]),
    ).toThrow();
  expect(() =>
    validateTask({ kind: "restore", layout: "king", slot: 65 }),
  ).toThrow();
  expect(() =>
    validateTask({ kind: "change", baseId: 1, mask: "000000" }),
  ).toThrow();
});
