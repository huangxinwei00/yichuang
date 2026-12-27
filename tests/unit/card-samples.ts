import { fresh, type Cards } from "../../src/lib/card-records";
import type { Attempt, Task } from "../../src/lib/card-types";
export function sample(s: Cards, day: number, task: Task, ok = true) {
  const r = fresh("practice", "independent");
  const a: Attempt = {
    task,
    runId: r.runId,
    choice: ok ? 23 : 4,
    index: 0,
    day,
    submittedAt: day * 86400000 + 1,
    source: "practice",
    difficulty: "independent",
    result: ok ? "independent" : "wrong",
    assisted: false,
  };
  r.questions = [{ task, options: [23, 4, 5] }];
  r.attempts = [a];
  r.rev = 1;
  r.done = true;
  s.runs.set(r.runId, r);
  return r;
}
