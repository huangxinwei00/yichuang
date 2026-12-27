export function shuffle<T>(items: readonly T[], random = Math.random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function board(
  order: readonly number[],
  start = 0,
  size = 64,
  random = Math.random,
) {
  if (![8, 64].includes(size) || start % 8 || start < 0 || start + size > 64)
    throw Error("range");
  return {
    start,
    slots: Array<number>(size).fill(0),
    pool: shuffle(order.slice(start, start + size), random),
    hints: Array<boolean>(size).fill(false),
    page: 0,
  };
}
export type Board = ReturnType<typeof board>;
// Positions 0…N-1 are targets, N…2N-1 are stable candidate slots.
export function move(b: Board, from: number, to: number) {
  const n = b.slots.length,
    a = [...b.slots, ...b.pool];
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    !a[from] ||
    from === to ||
    to < 0 ||
    to >= 2 * n ||
    (to >= n && (from >= n || a[to]))
  )
    return b;
  [a[from], a[to]] = [a[to], a[from]];
  return { ...b, slots: a.slice(0, n), pool: a.slice(n) };
}
export function undo(b: Board, previous: Board) {
  return { ...previous, hints: b.hints, page: b.page };
}
export function grade(b: Board, order: readonly number[]) {
  if (b.slots.includes(0)) throw Error("incomplete");
  return b.slots.map((v, i) =>
    v !== order[b.start + i]
      ? "wrong"
      : b.hints[i]
        ? "assisted"
        : "independent",
  );
}
