import { test, expect } from "vitest";
import { localDay, replay } from "../../src/lib/card-progress";
import type { Attempt } from "../../src/lib/card-types";
test("calendar scheduling, archive and reopen", () => {
  const a = (
    day: number,
    result: Attempt["result"] = "independent",
  ): Attempt => ({
    day,
    result,
    assisted: result === "assisted",
    runId: "r" + day + result,
    choice: result === "wrong" ? 4 : 23,
    task: { kind: "inner", baseId: 3 },
    index: 0,
    submittedAt: day,
    difficulty: "independent",
    source: "review",
  });
  const h = [a(0, "wrong")];
  const current = () => replay([...h, ...h].reverse()).get("inner:3")!;
  for (const d of [1, 4, 11, 25, 55]) {
    expect(current().due).toBe(d);
    h.push(a(d));
  }
  expect(current()).toMatchObject({ first: 55, due: null, level: 5 });
  h.push(a(56, "wrong"));
  expect(current()).toMatchObject({ first: 55, due: 57, level: 0 });
  h.splice(2);
  h.push(a(2), a(4, "assisted"), a(6));
  expect(current().due).toBe(13);
  expect(
    localDay(new Date(2027, 0, 1)) - localDay(new Date(2026, 11, 31, 23, 59)),
  ).toBe(1);
});
