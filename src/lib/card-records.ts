import { grade, type Board } from "./card-board";
import {
  judge,
  type Engine,
  type Question,
  layoutsList,
} from "./card-practice";
import {
  validateAttempt,
  validateTask,
  position,
  type Layout,
  type Attempt,
  type Task,
} from "./card-types";
import { replay, taskKey, tags, type Wrong } from "./card-progress";
export type Run = {
  v: 1;
  rev: number;
  runId: string;
  updated: number;
  difficulty: Attempt["difficulty"];
  source: Attempt["source"];
  questions: Question[];
  choice: number;
  hint: boolean;
  attempts: Attempt[];
  done: boolean;
  layout?: Layout;
  board?: Board;
  timer?: { ms: number; intact: boolean; running: boolean };
  planDay?: number;
};
export type Day = {
  v: 1;
  rev: number;
  day: number;
  tasks: Task[];
  completed: string[];
  goal?: number;
  reasons?: string[];
};
export type Cards = {
  runs: Map<string, Run>;
  wrong: Map<string, Wrong>;
  days: Map<number, Day>;
};
export type Row = [string, unknown];
export const empty = (): Cards => ({
  runs: new Map(),
  wrong: new Map(),
  days: new Map(),
});
export function fresh(
  source: Run["source"],
  difficulty: Run["difficulty"],
): Run {
  return {
    v: 1,
    rev: 0,
    runId:
      crypto.randomUUID?.() ??
      crypto.getRandomValues(new Uint32Array(4)).join("-"),
    updated: Date.now(),
    difficulty,
    source,
    questions: [],
    choice: 0,
    hint: false,
    attempts: [],
    done: false,
  };
}
export function check(ok: unknown): asserts ok {
  if (!ok) throw Error("Invalid card record");
}
export const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
const natural = (n: number) => Number.isSafeInteger(n) && n >= 0;
export function draft(r: Run) {
  return r.board?.slots.length === 64 && !r.done;
}
export function active(s: Cards, l: Layout) {
  return [...s.runs.values()].find((r) => draft(r) && r.layout === l);
}
export function validateRun(r: Run, e?: Engine) {
  check(
    r.v === 1 &&
      natural(r.rev) &&
      r.rev > 0 &&
      natural(r.updated) &&
      r.updated <= 8640000000000000 &&
      typeof r.runId === "string" &&
      /^[\w-]{1,90}$/.test(r.runId),
  );
  check(
    ["practice", "review", "board", "daily"].includes(r.source) &&
      ["challenge", "independent"].includes(r.difficulty) &&
      typeof r.done === "boolean" &&
      typeof r.hint === "boolean" &&
      Array.isArray(r.questions) &&
      Array.isArray(r.attempts),
  );
  if (r.timer)
    check(
      natural(r.timer.ms) &&
        typeof r.timer.running === "boolean" &&
        typeof r.timer.intact === "boolean" &&
        !(r.done && r.timer.running),
    );
  if (r.planDay !== undefined)
    check(natural(r.planDay) && r.source === "daily");
  const b = r.board,
    n = r.attempts.length;
  let scores: string[] = [];
  if (b) {
    check(
      r.source === "board" &&
        layoutsList.includes(r.layout!) &&
        !r.questions.length &&
        r.choice === 0,
    );
    const size = b.slots.length;
    check(
      Array.isArray(b.slots) &&
        Array.isArray(b.hints) &&
        [8, 64].includes(size) &&
        natural(b.start) &&
        b.start % 8 === 0 &&
        b.start + size <= 64 &&
        natural(b.page) &&
        b.page < size / 8 &&
        Array.isArray(b.pool) &&
        b.pool.length === size &&
        b.hints.length === size &&
        b.hints.every((h) => typeof h === "boolean"),
    );
    const ids = [...b.slots, ...b.pool].filter((x) => x !== 0);
    const order = e?.maps[r.layout!].order;
    check(
      ids.length === size &&
        new Set(ids).size === size &&
        ids.every(
          (x) =>
            position(x) &&
            (!order || order.slice(b.start, b.start + size).includes(x)),
        ),
    );
    check(n === (r.done ? size : 0));
    if (r.done && order) scores = grade(b, order);
  } else {
    check(
      !r.layout &&
        r.source !== "board" &&
        r.questions.length > 0 &&
        r.questions.length <= 64 &&
        n <= r.questions.length &&
        r.done ===
          (n === r.questions.length ||
            (r.planDay !== undefined &&
              n > 0 &&
              r.attempts[n - 1].day !== r.planDay)),
    );
    for (const q of r.questions) {
      validateTask(q.task);
      check(
        Array.isArray(q.options) &&
          q.options.length === 3 &&
          new Set(q.options).size === 3 &&
          q.options.every(position) &&
          (!e || q.options.includes(e.answer(q.task))),
      );
    }
    check(r.choice === 0 || r.questions[n]?.options.includes(r.choice));
  }
  r.attempts.forEach((a, i) => {
    validateAttempt(a);
    check(
      a.runId === r.runId &&
        a.index === i &&
        a.source === r.source &&
        a.difficulty === r.difficulty &&
        a.submittedAt <= r.updated &&
        a.day < 99999969,
    );
    if (b)
      check(
        a.task.kind === "restore" &&
          a.task.layout === r.layout &&
          a.task.slot === b.start + i + 1 &&
          a.choice === b.slots[i] &&
          a.assisted === b.hints[i] &&
          (!e || a.result === scores[i]),
      );
    else
      check(
        same(a.task, r.questions[i].task) &&
          r.questions[i].options.includes(a.choice) &&
          (!e || a.result === judge(a.choice, e.answer(a.task), a.assisted)),
      );
  });
}
export function rebuild(s: Cards) {
  const history = [...s.runs.values()].flatMap((r) => r.attempts);
  s.wrong = replay(history, s.wrong);
  const submitted = new Map<number, Set<string>>();
  for (const a of history) {
    if (a.source === "board" || !s.days.has(a.day)) continue;
    const keys = submitted.get(a.day) ?? new Set<string>();
    keys.add(taskKey(a.task));
    submitted.set(a.day, keys);
  }
  for (const d of s.days.values()) {
    const done = submitted.get(d.day);
    d.completed = d.tasks.map(taskKey).filter((k) => done?.has(k));
  }
  return s;
}
export function encode(s: Cards) {
  const out = new Map<string, string>();
  for (const r of s.runs.values()) {
    out.set("cardrun:" + r.runId, JSON.stringify(r));
    if (draft(r)) {
      const k = "carddraft:" + r.layout;
      check(!out.has(k));
      out.set(
        k,
        JSON.stringify({ v: 1, rev: r.rev, runId: r.runId, board: r.board }),
      );
    }
  }
  s.wrong.forEach((w, k) => out.set("cardwrong:" + k, JSON.stringify(w)));
  s.days.forEach((d) => out.set("cardday:" + d.day, JSON.stringify(d)));
  return out;
}
export function decode(rows: Row[], e?: Engine) {
  const s = empty(),
    raw = new Map<string, string>();
  for (const [k, v] of rows) {
    if (!k.startsWith("card")) continue;
    check(typeof v === "string" && !raw.has(k));
    const x = JSON.parse(v);
    check(x.v === 1 && natural(x.rev) && x.rev > 0);
    raw.set(k, v);
    if (k.startsWith("cardrun:")) {
      validateRun(x, e);
      s.runs.set(x.runId, x);
    } else if (k.startsWith("cardwrong:")) {
      check(tags.includes(x.tag) && natural(x.tagAt));
      s.wrong.set(taskKey(x.task), x);
    } else if (k.startsWith("cardday:")) {
      check(
        natural(x.day) &&
          x.day < 100000000 &&
          Array.isArray(x.tasks) &&
          x.tasks.length <= 16 &&
          new Set(x.tasks.map((t: Task) => taskKey(validateTask(t)))).size ===
            x.tasks.length,
      );
      if (x.goal !== undefined)
        check([4, 8, 16].includes(x.goal) && x.tasks.length <= x.goal);
      if (x.reasons !== undefined)
        check(
          Array.isArray(x.reasons) &&
            x.reasons.length === x.tasks.length &&
            x.reasons.every((v: string) =>
              ["intro", "weak", "due", "expand"].includes(v),
            ),
        );
      s.days.set(x.day, x);
    }
  }
  const normalized = encode(rebuild(s));
  check(normalized.size === raw.size);
  for (const [k, v] of raw)
    check(
      normalized.has(k) && same(JSON.parse(v), JSON.parse(normalized.get(k)!)),
    );
  return s;
}
export function merge(
  local: Cards,
  incoming: Cards,
  pick: Map<Layout, boolean>,
) {
  const out = structuredClone(local);
  for (const r of [...incoming.runs.values()].sort(
    (a, b) => Number(draft(a)) - Number(draft(b)),
  )) {
    const old = out.runs.get(r.runId);
    if (old) {
      const len = Math.min(old.attempts.length, r.attempts.length);
      // Daily lists may append questions or omit a task already done elsewhere.
      // Only the unsubmitted suffix may differ for the same frozen plan.
      const daily = old.planDay !== undefined && old.planDay === r.planDay;
      check(
        old.planDay === r.planDay &&
          (daily
            ? same(old.questions.slice(0, len), r.questions.slice(0, len))
            : same(old.questions, r.questions)) &&
          old.layout === r.layout &&
          old.source === r.source &&
          old.difficulty === r.difficulty,
      );
      check(same(old.attempts.slice(0, len), r.attempts.slice(0, len)));
      if (
        old.attempts.length > r.attempts.length ||
        old.done ||
        (!r.done &&
          !draft(r) &&
          old.attempts.length === r.attempts.length &&
          old.rev >= r.rev)
      )
        continue;
    }
    if (draft(r)) {
      const other = active(out, r.layout!);
      if (other && !same(other, r)) {
        check(pick.has(r.layout!));
        if (!pick.get(r.layout!)) continue;
        out.runs.delete(other.runId);
      }
    }
    out.runs.set(r.runId, structuredClone(r));
  }
  incoming.wrong.forEach((w, k) => {
    if (w.tagAt > (out.wrong.get(k)?.tagAt ?? -1)) out.wrong.set(k, w);
  });
  incoming.days.forEach((d, k) => {
    const current = out.days.get(k);
    if (
      !current ||
      (current.completed.length < current.tasks.length &&
        d.tasks.length > current.tasks.length &&
        same(current.tasks, d.tasks.slice(0, current.tasks.length)))
    )
      out.days.set(k, structuredClone(d));
  });
  return rebuild(out);
}
