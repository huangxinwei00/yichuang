import type { Task, Attempt } from "./card-types";
export function localDay(d = new Date()) {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}
export function taskKey(t: Task) {
  return t.kind === "restore"
    ? "restore:" + t.layout + ":" + t.slot
    : t.kind + ":" + t.baseId + (t.kind === "change" ? ":" + t.mask : "");
}
export const tags = ["", "name", "line", "inner", "change"];
export type Wrong = {
  v: 1;
  rev: number;
  task: Task;
  last: number;
  errors: number;
  due: number | null;
  level: number;
  first: number | null;
  tag: string;
  tagAt: number;
};
export function replay(history: Attempt[], old = new Map<string, Wrong>()) {
  const result = new Map<string, Wrong>(),
    seen = new Set<string>();
  for (const a of [...history].sort(
    (a, b) =>
      a.day - b.day ||
      a.submittedAt - b.submittedAt ||
      a.runId.localeCompare(b.runId) ||
      a.index - b.index,
  )) {
    const token = a.runId + ":" + a.index;
    if (seen.has(token)) continue;
    seen.add(token);
    const key = taskKey(a.task),
      w = result.get(key),
      prior = old.get(key);
    if (a.result === "wrong") {
      result.set(key, {
        v: 1,
        rev: (w?.rev || 0) + 1,
        task: a.task,
        last: a.choice,
        errors: (w?.errors || 0) + 1,
        due: a.day + 1,
        level: 0,
        first: w?.first ?? null,
        tag: prior?.tag || "",
        tagAt: prior?.tagAt || 0,
      });
    } else if (
      w &&
      a.followup === false &&
      a.result === "assisted" &&
      w.due !== null &&
      w.due <= a.day
    ) {
      w.due = a.day + 1;
      w.rev++;
    } else if (
      w &&
      !a.followup &&
      a.result === "independent" &&
      w.due !== null &&
      a.day >= w.due
    ) {
      w.level++;
      w.rev++;
      w.due = w.level === 5 ? null : a.day + [1, 3, 7, 14, 30][w.level];
      if (w.level === 5) w.first ??= a.day;
    }
  }
  return result;
}
