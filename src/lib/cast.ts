export const tri = ["111", "110", "101", "100", "011", "010", "001", "000"];
export const coins = (rand = Math.random) =>
  Array.from({ length: 3 }, () => (rand() < 0.5 ? 2 : 3));
export function stalks(rand = Math.random) {
  let n = 49;
  const log: number[][] = [];
  for (let i = 0; i < 3; i++) {
    const left = 1 + Math.floor(rand() * (4 * Math.floor((n - 2) / 4))),
      right = n - left - 1;
    const a = left % 4 || 4,
      b = right % 4 || 4;
    n -= 1 + a + b;
    log.push([left, right + 1, a, b, n]);
  }
  return { value: n / 4, log };
}
export function numbers(a: number, b: number, c = a + b) {
  if (![a, b, c].every((x) => Number.isSafeInteger(x) && x > 0))
    throw new Error("正整数");
  return [...(tri[(b - 1) % 8] + tri[(a - 1) % 8])].map((x, i) =>
    i === (c - 1) % 6 ? (x === "1" ? 9 : 6) : x === "1" ? 7 : 8,
  );
}
export function change(v: number[]) {
  if (v.length !== 6 || v.some((x) => ![6, 7, 8, 9].includes(x)))
    throw Error("六爻");
  const b = v.map((x) => x % 2).join(""),
    z = v.map((x) => +(x === 6 || x === 7)).join("");
  const idx = [0, 1, 2, 3, 4, 5],
    move = idx.filter((i) => b[i] !== z[i]),
    still = idx.filter((i) => b[i] === z[i]);
  const rule = [
    [-1],
    move,
    [...move].reverse(),
    [-1, -2],
    still,
    still,
    [["111111", "000000"].includes(b) ? 6 : -2],
  ][move.length];
  return { b, z, move, rule };
}
