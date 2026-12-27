import { test, expect } from "vitest";
import {
  firstAnswers,
  sequence,
  abilities,
  clock,
  best,
} from "../../src/lib/card-learning";
import { empty, merge } from "../../src/lib/card-records";
import { achievements } from "../../src/lib/card-report";
import { sample } from "./card-samples";
test("A10 ten skills use first valid answer per local date and task", () => {
  const s = empty();
  for (let i = 0; i < 8; i++)
    sample(s, i % 3, { kind: "inner", baseId: i + 1 }, i < 5);
  const h = sequence(s);
  const scores = abilities(firstAnswers([...h, ...h]), 3);
  expect(scores).toHaveLength(10);
  expect(scores[4]).toMatchObject({ good: 5, count: 8, level: 2 });
  expect(
    abilities(firstAnswers(h.map((a) => ({ ...a, day: 0 }))), 3)[4].level,
  ).toBe(1);
  expect(abilities(firstAnswers(h), 91)[4].count).toBe(0);
  expect(sequence(s)[0].day).toBe(0);
  expect(achievements(merge(s, s, new Map())).seals).toEqual(
    achievements(s).seals,
  );
});
test("A12 active time, assisted and incomplete runs cannot beat perfect run", () => {
  let now = 0;
  const c = clock(() => now);
  c.resume();
  now += 40000;
  c.stop();
  now += 300000;
  c.resume();
  now += 20000;
  expect(c.stop()).toBe(60000);
  const s = empty(),
    x = sample(s, 1, { kind: "inner", baseId: 3 });
  x.timer = { ms: 58000, running: false, intact: true };
  const y = sample(s, 2, { kind: "inner", baseId: 3 });
  y.timer = { ms: 1000, running: false, intact: false };
  expect(best(s, x).fastest).toBe(58000);
  y.timer.intact = true;
  y.attempts[0].result = "assisted";
  expect(best(s, x).fastest).toBe(58000);
});
