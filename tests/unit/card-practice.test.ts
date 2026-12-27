import { test, expect } from "vitest";
import { book } from "../../src/lib/book";
import { engine, judge, kinds } from "../../src/lib/card-practice";
test("4352 questions with two distinct distractors", () => {
  const e = engine(book.map((g) => ({ id: g.id, b: g.binary })));
  let count = 0;
  for (const { id: baseId } of book)
    for (const kind of kinds)
      for (let i = 1; i <= (kind === "change" ? 63 : 1); i++) {
        const q = e.question(
          kind === "change"
            ? { kind, baseId, mask: i.toString(2).padStart(6, "0") }
            : { kind, baseId },
        );
        expect(new Set(q.options).size).toBe(3);
        expect(
          q.options
            .reverse()
            .filter((x) => judge(x, e.answer(q.task), false) === "independent"),
        ).toHaveLength(1);
        count++;
      }
  expect(count).toBe(4352);
  expect(judge(3, 3, true)).toBe("assisted");
  expect(judge(4, 3, true)).toBe("wrong");
});
