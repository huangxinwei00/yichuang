import type { Cards } from "./card-records";
import type { Attempt } from "./card-types";
import {
  abilities,
  sequence,
  firstAnswers,
  thresholds,
  validCompletion,
} from "./card-learning";
import { kinds, layoutsList } from "./card-practice";
export function coverage(history: Attempt[]) {
  const cells = Array.from({ length: 64 }, (_, i) => ({
    id: i + 1,
    figure: null as number | null,
    name: null as number | null,
  }));
  for (const a of history) {
    const t = a.task;
    if (
      a.result === "independent" &&
      !a.followup &&
      (t.kind === "figure" || t.kind === "name")
    )
      cells[t.baseId - 1][t.kind] ??= a.day;
  }
  return cells.map((c) => ({
    ...c,
    both:
      c.figure !== null && c.name !== null ? Math.max(c.figure, c.name) : null,
    count: Number(c.figure !== null) + Number(c.name !== null),
  }));
}
export function achievements(s: Cards, h = sequence(s)) {
  const cells = coverage(h);
  const earned = (
    dates: (number | null | undefined)[],
    n: number,
  ): number | null =>
    dates.filter((x): x is number => x != null).sort((a, b) => a - b)[n - 1] ??
    null;
  const trainingDays = [...s.days.values()]
    .filter(validCompletion)
    .map((d) => d.day);
  const runs = [...s.runs.values()].filter(
    (r) =>
      r.done &&
      r.attempts.length &&
      (r.board || r.attempts.length === r.questions.length),
  );
  const debut = earned(
    [...runs.map((r) => r.attempts.at(-1)?.day), ...trainingDays],
    1,
  );
  const relations = kinds.slice(2).map((k) => {
    const days = new Map<number, number>();
    for (const a of h)
      if (
        !a.followup &&
        a.result === "independent" &&
        a.task.kind === k &&
        "baseId" in a.task &&
        !days.has(a.task.baseId)
      )
        days.set(a.task.baseId, a.day);
    return {
      key: k,
      count: days.size,
      day: earned([...days.values()], thresholds.relation),
    };
  });
  const boards = layoutsList.map((l) =>
    earned(
      runs
        .filter(
          (r) =>
            r.layout === l &&
            r.board?.slots.length === 64 &&
            r.attempts.filter((a) => a.result === "independent").length >=
              thresholds.full,
        )
        .map((r) => r.attempts[0].day),
      1,
    ),
  );
  const reviews = [...s.wrong.values()],
    mastered = earned(
      reviews.map((w) => w.first),
      1,
    );
  const seals = [
    { day: debut, value: Number(debut !== null), goal: 1 },
    {
      day: earned(
        cells.map((c) => c.both),
        64,
      ),
      value: cells.filter((c) => c.count === 2).length,
      goal: 64,
    },
    {
      day: earned(
        relations.map((v) => v.day),
        4,
      ),
      value: relations.reduce((sum, v) => sum + Math.min(8, v.count), 0),
      goal: 32,
    },
    {
      day: earned(boards, 4),
      value: boards.filter((x) => x !== null).length,
      goal: 4,
    },
    {
      day: mastered,
      value:
        mastered !== null ? 5 : Math.max(0, ...reviews.map((w) => w.level)),
      goal: 5,
    },
    { day: earned(trainingDays, 7), value: trainingDays.length, goal: 7 },
  ];
  return { seals, cells, relations, boards };
}
export function report(
  s: Cards,
  today: number,
  n: 7 | 30,
  difficulty: Attempt["difficulty"],
) {
  const h = sequence(s),
    first = firstAnswers(h);
  const current = abilities(first, today, n, difficulty),
    prior = abilities(first, today - n, n, difficulty);
  const scores = current.map((v, i) => ({
    ...v,
    previous: prior[i],
    delta:
      v.enough && prior[i].enough
        ? Math.round((v.ratio - prior[i].ratio) * 10000) / 100
        : null,
  }));
  const calendar = Array.from({ length: n }, (_, i) => {
    const day = today - n + i,
      d = s.days.get(day),
      attempts = h.filter((a) => a.day === day);
    return {
      day,
      count: d?.completed.length ?? 0,
      target: d?.tasks.length ?? 0,
      done: !!d && validCompletion(d),
      extra:
        attempts.filter((a) => a.source !== "board").length -
        (d?.completed.length ?? 0),
      boards: new Set(
        attempts.filter((a) => a.source === "board").map((a) => a.runId),
      ).size,
    };
  });
  const milestones = achievements(s, h);
  const newBoth = milestones.cells.filter(
    (c) => c.both !== null && c.both >= today - n && c.both < today,
  ).length;
  const newMastery = [...s.wrong.values()].filter(
    (w) => w.first !== null && w.first >= today - n && w.first < today,
  ).length;
  return { calendar, scores, newBoth, newMastery, ...milestones };
}
