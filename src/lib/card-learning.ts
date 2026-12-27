import { kinds, layoutsList } from "./card-practice";
import { taskKey, type Wrong } from "./card-progress";
import type { Cards, Run, Day } from "./card-records";
import type { Task, Attempt } from "./card-types";
export const skills = [...kinds, ...layoutsList] as const;
export type Skill = (typeof skills)[number];
export const skill = (x: Task): Skill =>
  x.kind === "restore" ? x.layout : x.kind;
export const dateText = (n: number) =>
  new Date(n * 86400000).toISOString().slice(0, 10);
export const thresholds = {
  samples: 8,
  keys: 4,
  days: 2,
  weak: 0.7,
  stable: 0.9,
  full: 58,
  relation: 8,
};
export function sequence(s: Cards) {
  return [...s.runs.values()]
    .flatMap((r) => r.attempts)
    .sort(
      (a, b) =>
        a.day - b.day ||
        a.submittedAt - b.submittedAt ||
        a.runId.localeCompare(b.runId) ||
        a.index - b.index,
    );
}
export function firstAnswers(history: Attempt[]) {
  const seen = new Set<string>();
  return history.filter((a) => {
    const k = a.day + ":" + taskKey(a.task);
    if (a.followup || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
export function abilities(
  first: Attempt[],
  end: number,
  days = 30,
  difficulty?: Attempt["difficulty"],
) {
  const pool = first.filter(
    (a) =>
      a.day >= end - days &&
      a.day < end &&
      (!difficulty || a.difficulty === difficulty),
  );
  return skills.map((key) => {
    const rows = pool.filter((a) => skill(a.task) === key),
      count = rows.length,
      good = rows.filter((a) => a.result === "independent").length;
    const unique = new Set(rows.map((a) => taskKey(a.task))).size,
      dates = new Set(rows.map((a) => a.day)).size;
    const enough =
        count >= thresholds.samples &&
        unique >= thresholds.keys &&
        dates >= thresholds.days,
      ratio = count ? good / count : 0;
    return {
      key,
      rows,
      good,
      count,
      unique,
      dates,
      ratio,
      enough,
      last: rows.at(-1)?.day ?? -1,
      level: !count
        ? 0
        : !enough
          ? 1
          : ratio < thresholds.weak
            ? 2
            : ratio < thresholds.stable
              ? 4
              : 3,
    };
  });
}
export const percent = (good: number, count: number) =>
  count ? Math.round((good / count) * 100) + "%" : "—";
export const due = (s: Cards, day: number) =>
  [...s.wrong.values()]
    .filter((w) => w.due !== null && w.due <= day)
    .sort(
      (a, b) =>
        a.due! - b.due! ||
        b.errors - a.errors ||
        taskKey(a.task).localeCompare(taskKey(b.task)),
    );
export function validCompletion(d: Day) {
  return (
    d.tasks.length > 0 &&
    d.tasks.length === d.completed.length &&
    d.tasks.length >= (d.goal ?? d.tasks.length)
  );
}
export function dayAttempts(d: Day, history: Attempt[]) {
  const map = new Map<string, Attempt>();
  for (const a of history) {
    const k = taskKey(a.task);
    if (
      a.day === d.day &&
      a.source !== "board" &&
      d.completed.includes(k) &&
      !map.has(k)
    )
      map.set(k, a);
  }
  return [...map.values()];
}
export function poolFor(key: Skill): Task[] {
  return Array.from({ length: 64 }, (_, i): Task => {
    if ((layoutsList as readonly string[]).includes(key))
      return {
        kind: "restore",
        layout: key as (typeof layoutsList)[number],
        slot: i + 1,
      };
    if (key === "change")
      return {
        kind: key,
        baseId: i + 1,
        mask: "100000".slice(6 - (i % 6)) + "100000".slice(0, 6 - (i % 6)),
      };
    return {
      kind: key as Exclude<(typeof kinds)[number], "change">,
      baseId: i + 1,
    };
  });
}
export function plan(
  s: Cards,
  day: number,
  goal: number,
  random = Math.random,
  existing?: Day,
  available: Task[] = skills.flatMap(poolFor),
): Day {
  const first = firstAnswers(sequence(s)),
    history = new Map(first.map((a) => [taskKey(a.task), a.day]));
  const tasks = existing ? [...existing.tasks] : [],
    reasons = existing?.reasons?.slice() ?? tasks.map(() => "expand");
  const used = new Set(tasks.map(taskKey));
  const eligible = (t: Task) =>
    !used.has(taskKey(t)) && history.get(taskKey(t)) !== day;
  const push = (t: Task, why: string) => {
    if (tasks.length < goal && eligible(t)) {
      tasks.push(t);
      reasons.push(why);
      used.add(taskKey(t));
    }
  };
  for (const w of due(s, day)) push(w.task, "due");
  const candidates = available
    .filter((t) => eligible(t) && s.wrong.get(taskKey(t))?.due == null)
    .map((t) => ({ t, tie: random(), last: history.get(taskKey(t)) ?? -1 }))
    .sort((a, b) => a.last - b.last || a.tie - b.tie);
  const weak = abilities(first, day + 1)
    .filter((a) => a.level === 2)
    .sort((a, b) => a.ratio - b.ratio || a.last - b.last);
  const limit = tasks.length + Math.ceil((goal - tasks.length) / 2);
  for (const w of weak)
    for (const { t } of candidates)
      if (tasks.length < limit && skill(t) === w.key) push(t, "weak");
  const take = (key: Skill, why: string) => {
    const prev = tasks.at(-1);
    const c =
      candidates.find(
        (c) =>
          skill(c.t) === key &&
          eligible(c.t) &&
          (!prev ||
            !("baseId" in prev) ||
            !("baseId" in c.t) ||
            prev.baseId !== c.t.baseId),
      ) ?? candidates.find((c) => skill(c.t) === key && eligible(c.t));
    if (c) push(c.t, why);
  };
  if (!first.length && !s.wrong.size)
    for (const k of [
      "figure",
      "name",
      "opposite",
      "reverse",
      "figure",
      "name",
      "inner",
      "change",
    ] as const)
      take(k, "intro");
  const learned = new Set(
    first.filter((a) => a.result === "independent").map((a) => taskKey(a.task)),
  );
  for (const { t } of candidates)
    if (
      (t.kind === "figure" || t.kind === "name") &&
      !learned.has(taskKey(t)) &&
      learned.has((t.kind === "name" ? "figure:" : "name:") + t.baseId)
    )
      push(t, "expand");
  for (const { t } of candidates)
    if (t.kind === "figure" || t.kind === "name")
      if (!learned.has(taskKey(t))) push(t, "expand");
  for (const { t } of candidates) push(t, "expand");
  return {
    v: 1,
    rev: (existing?.rev ?? 0) + 1,
    day,
    tasks,
    reasons,
    goal,
    completed: existing?.completed.slice() ?? [],
  };
}
export function clock(now = () => performance.now()) {
  let start: number | undefined,
    total = 0;
  return {
    resume() {
      start ??= now();
    },
    stop() {
      if (start !== undefined) {
        total += Math.max(0, now() - start);
        start = undefined;
      }
      return Math.round(total);
    },
    value() {
      return Math.round(total + (start === undefined ? 0 : now() - start));
    },
    reset(ms = 0) {
      total = ms;
      start = undefined;
    },
  };
}
export function comparable(r: Run) {
  return [
    r.source,
    r.difficulty,
    r.layout,
    r.board?.start,
    r.board?.slots.length,
    r.questions
      .map((q) => skill(q.task))
      .sort()
      .join(","),
  ].join("/");
}
export function best(s: Cards, run: Run) {
  let highest = 0,
    fastest: number | undefined;
  for (const r of s.runs.values()) {
    if (
      !r.done ||
      !r.attempts.length ||
      (!r.board && r.attempts.length !== r.questions.length) ||
      comparable(run) !== comparable(r)
    )
      continue;
    const n = r.attempts.filter((a) => a.result === "independent").length;
    highest = Math.max(highest, n / r.attempts.length);
    if (r.timer?.intact && n === r.attempts.length)
      fastest = Math.min(fastest ?? Infinity, r.timer.ms);
  }
  return { highest, fastest };
}
export function isEarly(w: Wrong | undefined, day: number) {
  return !w || w.due === null || w.due > day;
}
