import { test, expect } from "vitest";
import { due, plan, validCompletion } from "../../src/lib/card-learning";
import { empty, rebuild } from "../../src/lib/card-records";
import { sample } from "./card-samples";
test("A10 first day, weak, due, expansion and short pools", () => {
  const s = empty();
  expect(plan(s, 4, 8, () => 0.5).tasks.map((x) => x.kind)).toEqual([
    "figure",
    "name",
    "opposite",
    "reverse",
    "figure",
    "name",
    "inner",
    "change",
  ]);
  for (let i = 0; i < 8; i++)
    sample(s, i % 3, { kind: "inner", baseId: i + 1 }, i < 5);
  const d = plan(rebuild(s), 4, 8, () => 0.5);
  expect(d.reasons).toEqual([
    "due",
    "due",
    "due",
    "weak",
    "weak",
    "weak",
    "expand",
    "expand",
  ]);
  expect(d.tasks.slice(3, 6).every((x) => x.kind === "inner")).toBe(true);
  for (let i = 0; i < 9; i++)
    sample(s, 3, { kind: "name", baseId: i + 1 }, false);
  const a = plan(rebuild(s), 4, 8);
  expect(a.reasons).toEqual(Array(8).fill("due"));
  expect(due(s, 4)).toHaveLength(12);
  const short = plan(empty(), 1, 8, () => 0, undefined, [
    { kind: "name", baseId: 1 },
  ]);
  expect(short.tasks).toHaveLength(1);
  short.completed = ["name:1"];
  expect(validCompletion(short)).toBe(false);
});
test("A10 whole boards do not replace a daily task", () => {
  const s = empty(),
    task = { kind: "restore" as const, layout: "king" as const, slot: 1 };
  const d = plan(s, 4, 4, () => 0, undefined, [task]);
  s.days.set(4, d);
  const r = sample(s, 4, task);
  r.attempts[0].source = "board";
  expect(rebuild(s).days.get(4)?.completed).toHaveLength(0);
  sample(s, 4, task);
  expect(rebuild(s).days.get(4)?.completed).toHaveLength(1);
});

import { merge, fresh } from "../../src/lib/card-records";
test("A11 a backup made before extending a frozen day never shrinks it", () => {
  const a = empty(),
    d = plan(a, 4, 4, () => 0);
  const r = fresh("daily", "independent");
  r.rev = 1;
  r.planDay = 4;
  r.questions = d.tasks.map((task) => ({ task, options: [1, 2, 3] }));
  a.days.set(4, d);
  a.runs.set(r.runId, r);
  const b = structuredClone(a),
    next = plan(b, 4, 8, () => 0, d);
  b.days.set(4, next);
  b.runs.set(r.runId, {
    ...r,
    rev: 2,
    questions: next.tasks.map((task) => ({ task, options: [1, 2, 3] })),
  });
  for (const m of [merge(a, b, new Map()), merge(b, a, new Map())]) {
    expect(m.days.get(4)?.tasks).toEqual(next.tasks);
    expect(m.runs.get(r.runId)?.questions).toHaveLength(8);
  }
});
