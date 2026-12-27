import { test, expect } from "vitest";
import { board, move, undo, grade } from "../../src/lib/card-board";
import { book } from "../../src/lib/book";
import { engine } from "../../src/lib/card-practice";
test("moves conserve IDs and score slots only once", () => {
  const maps = engine(book.map((g) => ({ id: g.id, b: g.binary }))).maps;
  for (const { order } of Object.values(maps)) {
    let b = board(order, 0, 64, () => 0);
    for (let i = 0; i < 64; i++) {
      b = move(b, 64 + b.pool.indexOf(order[i]), i);
      expect(new Set([...b.slots, ...b.pool].filter(Boolean)).size).toBe(64);
    }
    expect(move(b, 0, 0)).toBe(b);
    const pair = move(b, 7, 56);
    expect(grade(pair, order).filter((v) => v === "independent")).toHaveLength(
      62,
    );
    expect(
      grade(move(pair, 0, 7), order).filter((v) => v === "wrong"),
    ).toHaveLength(3);
    const ret = move(pair, 0, 64),
      replace = move(ret, 64, 1);
    expect(replace.pool[0]).toBe(pair.slots[1]);
    replace.hints[1] = true;
    expect(undo(replace, ret).hints[1]).toBe(true);
    const small = board(order, 0, 8);
    small.slots = [...order.slice(0, 8)];
    small.pool.fill(0);
    small.hints[0] = true;
    expect(grade(small, order).filter((v) => v === "independent")).toHaveLength(
      7,
    );
  }
});
