import { test, expect } from "vitest";
import {
  empty,
  decode,
  encode,
  fresh,
  merge,
} from "../../src/lib/card-records";
import { board } from "../../src/lib/card-board";
import { book } from "../../src/lib/book";
import { engine } from "../../src/lib/card-practice";
import { restore } from "../../src/lib/study";
test("v1 graph and invalid records", async () => {
  const e = engine(book.map((g) => ({ id: g.id, b: g.binary }))),
    s = empty();
  const r = fresh("board", "independent");
  r.rev = 1;
  r.layout = "king";
  r.board = board(e.maps.king.order);
  s.runs.set(r.runId, r);
  const rows = [...encode(s)];
  expect(decode(rows, e)).toEqual(s);
  expect(merge(s, s, new Map())).toEqual(s);
  expect(
    await restore(
      JSON.stringify({ v: 1, rows: [["note:1", "x"], ...rows] }),
      "",
    ),
  ).toHaveLength(3);
  expect(() => decode(rows.slice(1), e)).toThrow();
  r.board.pool[0] = r.board.pool[1];
  expect(() => decode([...encode(s)], e)).toThrow();
  r.done = true;
  expect(() => decode([...encode(s), rows[1]], e)).toThrow();
  expect(() =>
    decode([
      ["cardwrong:inner:3", JSON.stringify({ v: 1, rev: 1, tag: "illegal" })],
    ]),
  ).toThrow();
  expect(() =>
    decode([
      [
        "cardday:1",
        JSON.stringify({
          v: 1,
          rev: 1,
          day: 1,
          tasks: [{ kind: "change", baseId: 1, mask: "000000" }],
        }),
      ],
    ]),
  ).toThrow();
});
