import { change } from "./cast";
import { six, type Relation } from "./card-types";
export function derive(b: string, kind: Relation, mask = "000000") {
  six(b);
  six(mask);
  const from =
    kind === "inner"
      ? [2, 3, 4, 3, 4, 5]
      : kind === "reverse"
        ? [6, 5, 4, 3, 2, 1]
        : [1, 2, 3, 4, 5, 6];
  const result =
    kind === "change"
      ? change(
          [...b].map((v, i) =>
            mask[i] === "1" ? (v === "1" ? 9 : 6) : v === "1" ? 7 : 8,
          ),
        ).z
      : from
          .map((n) => (kind === "opposite" ? 1 - Number(b[n - 1]) : b[n - 1]))
          .join("");
  return { from, result };
}
export function relatedBits(b: string) {
  return (["inner", "opposite", "reverse"] as const).map(
    (kind) => derive(b, kind).result,
  );
}
