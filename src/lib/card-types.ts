export type GuaId = number;
export type Slot = number;
export type Bits = string;
export type Mask = Bits;
export type Layout = "king" | "square" | "circle" | "palace";
export type Relation = "opposite" | "reverse" | "inner" | "change";
export type Task =
  | { kind: "figure" | "name" | Exclude<Relation, "change">; baseId: GuaId }
  | { kind: "change"; baseId: GuaId; mask: Mask }
  | { kind: "restore"; layout: Layout; slot: Slot };
export type CardRecordKey =
  | `carddraft:${Layout}`
  | `cardrun:${string}`
  | `cardwrong:${string}`
  | `cardday:${number}`;
export type Attempt = {
  followup?: boolean;
  runId: string;
  index: number;
  day: number;
  submittedAt: number;
  task: Task;
  choice: GuaId;
  assisted: boolean;
  result: "independent" | "assisted" | "wrong";
  difficulty: "independent" | "challenge";
  source: "daily" | "practice" | "review" | "board";
};
export function position(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 64) throw Error("Invalid position");
  return n;
}
export function six(b: string) {
  if (typeof b !== "string" || !/^[01]{6}$/.test(b))
    throw Error("Invalid hexagram");
  return b;
}
export function validateTask(task: Task) {
  if (task.kind === "restore") {
    if (!["king", "square", "circle", "palace"].includes(task.layout))
      throw Error("Invalid layout");
    position(task.slot);
  } else {
    position(task.baseId);
    if (
      !["figure", "name", "opposite", "reverse", "inner", "change"].includes(
        task.kind,
      )
    )
      throw Error("Invalid task");
    if (task.kind === "change" && six(task.mask) === "000000")
      throw Error("No moving line");
  }
  return task;
}
export function validateAttempt(a: Attempt) {
  validateTask(a.task);
  position(a.choice);
  if (
    typeof a.runId !== "string" ||
    !a.runId.trim() ||
    [a.index, a.day, a.submittedAt].some(
      (v) => !Number.isSafeInteger(v) || v < 0,
    ) ||
    (a.followup !== undefined && typeof a.followup !== "boolean") ||
    typeof a.assisted !== "boolean" ||
    !["daily", "practice", "review", "board"].includes(a.source) ||
    !["independent", "challenge"].includes(a.difficulty) ||
    (a.result !== "wrong" &&
      a.result !== (a.assisted ? "assisted" : "independent"))
  )
    throw Error("Invalid attempt");
  return a;
}
export function indexCards<
  T extends { id: number; binary: string; url: string },
>(cards: T[]) {
  const ids = new Map<number, T>(),
    byBits = new Map<string, T>(),
    urls = new Set<string>();
  for (const c of cards) {
    if (!/^gua\/[a-z0-9-]+\/$/.test(c.url)) throw Error("Invalid path");
    ids.set(position(c.id), c);
    byBits.set(six(c.binary), c);
    urls.add(c.url);
  }
  if ([cards.length, ids.size, byBits.size, urls.size].some((n) => n !== 64))
    throw Error("Incomplete deck");
  return { ids, byBits };
}
