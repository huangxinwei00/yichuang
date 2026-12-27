import { derive } from "./card-core";
import { layouts } from "./card-layouts";
import { shuffle } from "./card-board";
import { validateTask, type Task } from "./card-types";
export const kinds = [
  "figure",
  "name",
  "opposite",
  "reverse",
  "inner",
  "change",
] as const;
export const layoutsList = ["king", "square", "circle", "palace"] as const;
export function engine(cards: { id: number; b: string }[]) {
  const bits = new Map(cards.map((c) => [c.id, c.b])),
    ids = new Map(cards.map((c) => [c.b, c])),
    maps = layouts(ids);
  function answer(task: Task) {
    validateTask(task);
    if (task.kind === "restore") return maps[task.layout].order[task.slot - 1];
    if (task.kind === "figure" || task.kind === "name") return task.baseId;
    return ids.get(
      derive(
        bits.get(task.baseId)!,
        task.kind,
        task.kind === "change" ? task.mask : undefined,
      ).result,
    )!.id;
  }
  function question(task: Task, random = Math.random) {
    const id = answer(task),
      b = bits.get(id)!;
    const near = Array.from(
      { length: 6 },
      (_, i) =>
        ids.get(
          derive(b, "change", "0".repeat(i) + "1" + "0".repeat(5 - i)).result,
        )!.id,
    );
    return {
      task,
      options: shuffle([id, ...shuffle(near, random).slice(0, 2)], random),
    };
  }
  return { answer, question, maps };
}
export type Engine = ReturnType<typeof engine>;
export type Question = ReturnType<Engine["question"]>;
export function makeTask(
  kind: (typeof kinds)[number],
  baseId: number,
  challenge = false,
): Task {
  if (kind !== "change") return { kind, baseId };
  const n = challenge ? 2 + Math.floor(Math.random() * 5) : 1;
  return {
    kind,
    baseId,
    mask: shuffle([..."111111".slice(0, n), ..."000000".slice(n)]).join(""),
  };
}
export function judge(choice: number, answer: number, assisted: boolean) {
  return choice !== answer ? "wrong" : assisted ? "assisted" : "independent";
}
