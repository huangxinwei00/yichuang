import { createStore, entries, getMany } from "idb-keyval";
import {
  active,
  fresh,
  type Day,
  decode,
  draft,
  encode,
  rebuild,
  same,
  validateRun,
  check,
  type Run,
  type Row,
  type Cards,
} from "./card-records";
import type { Engine } from "./card-practice";
import { tags, taskKey } from "./card-progress";
const store = createStore("keyval-store", "keyval");
export async function readCards(e: Engine) {
  return decode(await entries<string, unknown>(), e);
}
// Read, compare and write in the same transaction. Resolve only after commit.
function atomic<T>(all: boolean, fn: (rows: Row[], db: IDBObjectStore) => T) {
  return store(
    "readwrite",
    (db) =>
      new Promise<T>((resolve, reject) => {
        let result: T, reason: unknown;
        const tx = db.transaction,
          rows: Row[] = [];
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(reason || tx.error || Error("aborted"));
        const req = db.openCursor(
          all ? undefined : IDBKeyRange.bound("card", "card\uffff"),
        );
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) {
            rows.push([String(cursor.key), cursor.value]);
            cursor.continue();
            return;
          }
          try {
            result = fn(rows, db);
          } catch (err) {
            reason = err;
            if (!tx.error) {
              try {
                tx.abort();
              } catch {
                /* already aborted */
              }
            }
          }
        };
      }),
  );
}
function write(e: Engine, apply: (s: Cards) => void) {
  return atomic(false, (rows, db) => {
    const s = decode(rows, e),
      before = new Map(rows);
    apply(s);
    const after = encode(rebuild(s));
    for (const [k, v] of after) if (before.get(k) !== v) db.put(v, k);
    for (const k of before.keys()) if (!after.has(k)) db.delete(k);
    return s;
  });
}
export function save(e: Engine, next: Run, restart?: Run, expected?: Run) {
  return write(e, (s) => {
    const old = s.runs.get(next.runId);
    if (old && old.attempts.length && same(old, { ...next, rev: next.rev + 1 }))
      return;
    if (expected) check(same(old, expected));
    if (restart) {
      check(
        draft(restart) &&
          same(active(s, restart.layout!), restart) &&
          restart.layout === next.layout &&
          next.runId !== restart.runId,
      );
      s.runs.delete(restart.runId);
    }
    check(!old?.done && (old?.rev ?? 0) === next.rev);
    if (old)
      check(
        old.source === next.source &&
          old.layout === next.layout &&
          old.difficulty === next.difficulty &&
          same(old.questions, next.questions) &&
          same(old.attempts, next.attempts.slice(0, old.attempts.length)),
      );
    const r = { ...next, rev: next.rev + 1 };
    validateRun(r, e);
    s.runs.set(r.runId, r);
  });
}
export function labelWrong(e: Engine, k: string, tag: string) {
  return write(e, (s) => {
    const w = s.wrong.get(k);
    check(w && tags.includes(tag));
    w.tag = tag;
    w.tagAt = Math.max(Date.now(), w.tagAt + 1);
  });
}
export function restoreRows(previous: Row[], rows: Row[], replace: boolean) {
  return atomic(true, (current, db) => {
    const old = new Map(previous);
    check(
      current.length === old.size &&
        current.every(([k, v]) => old.has(k) && same(old.get(k), v)),
    );
    if (replace) db.clear();
    else for (const [k] of current) if (k.startsWith("card")) db.delete(k);
    for (const [k, v] of rows) if (!k.startsWith("pref:")) db.put(v, k);
  });
}

// Only the first launch freezes a day's list. Other entries can already have
// answered a task. Reconcile that suffix while preserving every submitted row.
export function openDay(
  e: Engine,
  requested: Day,
  timed: boolean,
  extend = false,
) {
  return write(e, (s) => {
    const current = s.days.get(requested.day);
    if (!current) s.days.set(requested.day, structuredClone(requested));
    else if (
      extend &&
      requested.tasks.length > current.tasks.length &&
      current.completed.length < current.tasks.length
    ) {
      check(
        same(current.tasks, requested.tasks.slice(0, current.tasks.length)),
      );
      s.days.set(current.day, structuredClone(requested));
    }
    const d = rebuild(s).days.get(requested.day)!;
    const todo = d.tasks.filter((t) => !d.completed.includes(taskKey(t)));
    const old = [...s.runs.values()].find(
      (r) => r.planDay === d.day && !r.done,
    );
    if (!todo.length) return;
    const r = old ?? fresh("daily", "independent");
    const n = r.attempts.length;
    const suffix = r.questions.slice(n);
    const list = todo.map(
      (t) =>
        suffix.find((q) => taskKey(q.task) === taskKey(t)) ?? e.question(t),
    );
    if (!same(list, suffix)) {
      if (!same(suffix[0], list[0])) {
        r.choice = 0;
        r.hint = false;
      }
      r.questions = [...r.questions.slice(0, n), ...list];
      r.rev++;
      r.updated = Math.max(r.updated, Date.now());
      if (!old && timed) r.timer = { ms: 0, intact: true, running: false };
      r.planDay = d.day;
      validateRun(r, e);
      s.runs.set(r.runId, r);
    }
  });
}
export async function historyPage(ids: string[], page: number, size = 12) {
  const keys = ids
    .slice(page * size, (page + 1) * size)
    .map((id) => "cardrun:" + id);
  const data = await getMany<string>(keys, store);
  return data.filter(Boolean).map((s) => JSON.parse(s!) as Run);
}
