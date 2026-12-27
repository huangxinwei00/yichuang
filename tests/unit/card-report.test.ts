import { test, expect } from "vitest";
import { report } from "../../src/lib/card-report";
import { empty, rebuild } from "../../src/lib/card-records";
import { sample } from "./card-samples";
test("A10 same difficulty, adjacent periods and yesterday cutoff", () => {
  const s = empty();
  for (let i = 0; i < 8; i++) {
    sample(s, i % 3, { kind: "inner", baseId: i + 1 }, i < 3);
    sample(s, 7 + (i % 3), { kind: "inner", baseId: i + 1 }, i < 5);
  }
  const r = () => report(s, 14, 7, "independent");
  expect(r().scores[4].delta).toBe(25);
  sample(s, 14, { kind: "inner", baseId: 12 });
  expect(r().scores[4].delta).toBe(25);
  expect(report(s, 14, 7, "challenge").scores[4].delta).toBeNull();
  expect(report(s, 14, 30, "independent").scores[4].delta).toBeNull();
});
test("A10 map, due and lifetime evidence", () => {
  const s = empty();
  for (let i = 1; i <= 30; i++) {
    sample(s, 0, { kind: "figure", baseId: i });
    if (i <= 18) sample(s, 1, { kind: "name", baseId: i });
  }
  for (const day of [0, 1, 4, 11, 25])
    sample(s, day, { kind: "inner", baseId: 3 }, day > 0);
  const r = report(rebuild(s), 30, 30, "independent");
  expect(
    [2, 1, 0].map((n) => r.cells.filter((x) => x.count === n).length),
  ).toEqual([18, 12, 34]);
  expect(s.wrong.get("inner:3")).toMatchObject({ level: 4, due: 55 });
  expect(r.newBoth).toBe(18);
  expect(r.seals[4].value).toBe(4);
});

import { achievements } from "../../src/lib/card-report";
import { merge } from "../../src/lib/card-records";
import { board } from "../../src/lib/card-board";
import { layoutsList } from "../../src/lib/card-practice";
import { poolFor } from "../../src/lib/card-learning";
test("A10 all six milestones keep the earliest date after a relapse and duplicate import", () => {
  const s = empty();
  for (const key of [
    "figure",
    "name",
    "opposite",
    "reverse",
    "inner",
    "change",
  ] as const) {
    for (const task of poolFor(key).slice(
      0,
      key === "figure" || key === "name" ? 64 : 8,
    ))
      sample(s, 1, task);
  }
  for (const layout of layoutsList) {
    const tasks = poolFor(layout);
    const r = sample(s, 2, tasks[0]);
    const order = tasks.map((_, i) => i + 1);
    r.source = "board";
    r.layout = layout;
    r.board = { ...board(order), slots: order, pool: order.map(() => 0) };
    r.questions = [];
    r.attempts = tasks.map((task, index) => ({
      ...r.attempts[0],
      source: "board",
      index,
      task,
      result: index < 58 ? "independent" : "assisted",
      assisted: index >= 58,
    }));
  }
  for (let day = 3; day <= 9; day++) {
    const tasks = poolFor("figure").slice(0, 4);
    s.days.set(day, { day, v: 1, rev: 1, tasks, completed: [], goal: 4 });
    for (const task of tasks) sample(s, day, task);
  }
  for (const day of [1, 2, 5, 12, 26, 56, 57])
    sample(s, day, { kind: "inner", baseId: 11 }, day !== 1 && day !== 57);
  rebuild(s);
  expect(achievements(s).seals.map((v) => v.day)).toEqual([1, 1, 1, 2, 56, 9]);
  expect(s.wrong.get("inner:11")?.level).toBe(0);
  expect(achievements(merge(s, s, new Map())).seals).toEqual(
    achievements(s).seals,
  );
});
