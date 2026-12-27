import { test, expect } from "@playwright/test";
import { rows, wrong } from "./card-helper";
test("A09 review preserves original task, tag and early schedule", async ({
  page: p,
}) => {
  await p.goto("/cards/");
  await wrong(p);
  await p.selectOption("#tag", { index: 2 });
  await expect
    .poll(async () => (await rows(p))["cardwrong:inner:3"].tag)
    .toBe("line");
  const first = (await rows(p))["cardwrong:inner:3"];
  await p.click("#nextQ");
  await p.click("#ct-review");
  await p.selectOption("#filter1", { index: 5 });
  await p.click("#peek0");
  await expect(p.locator("#peek0")).toContainText("山地剥");
  await p.click("#redo0");
  await p.waitForSelector("#opt0");
  const run = Object.values(await rows(p)).find((x) => x.source === "review");
  expect(run.questions[0].task).toEqual({ kind: "inner", baseId: 3 });
  await p.click("#opt" + run.questions[0].options.indexOf(23));
  await p.click("#submit");
  await p.waitForSelector("#nextQ");
  expect((await rows(p))["cardwrong:inner:3"]).toEqual(first);
  await p.click("#nextQ");
  await expect(p.locator("#redo0")).toBeFocused();
  await p.goto("/me/");
  await p.click("[data-card-entry=review]");
  await expect(p.locator("#redo0")).toBeVisible();
});

test("A09 four independent keys, repeat import preserves legacy and tags", async ({
  page: p,
}) => {
  const { engine } = await import("../../src/lib/card-practice");
  const { fresh, empty, rebuild, encode } =
    await import("../../src/lib/card-records");
  const { localDay } = await import("../../src/lib/card-progress");

  const e = engine(await (await p.request.get("/book.json")).json());
  const s = empty(),
    day = localDay() - 1;
  const tasks = [
    { kind: "inner", baseId: 3 },
    { kind: "change", baseId: 3, mask: "100000" },
    { kind: "change", baseId: 3, mask: "000001" },
    { kind: "restore", layout: "square", slot: 30 },
  ] as const;
  for (const task of tasks) {
    const x = fresh("practice", "independent");
    x.questions = [e.question(task)];
    x.rev = 2;
    x.done = true;
    x.attempts = [
      {
        task,
        choice: x.questions[0].options.find((id) => id !== e.answer(task))!,
        runId: x.runId,
        index: 0,
        day,
        submittedAt: x.updated - 86400000,
        source: "practice",
        difficulty: "independent",
        result: "wrong",
        assisted: false,
      },
    ];
    s.runs.set(x.runId, x);
  }
  rebuild(s);
  const w = s.wrong.get("inner:3")!;
  w.tag = "line";
  w.tagAt = Date.now();
  const content = JSON.stringify({ v: 1, rows: [...encode(s), ["test:1", 7]] });
  await p.goto("/me/");
  p.on("dialog", (d) => d.accept());
  for (let i = 0; i < 2; i++) {
    await p.setInputFiles("#file", {
      name: "archive.json",
      mimeType: "application/json",
      buffer: Buffer.from(content),
    });
    await Promise.all([p.waitForEvent("load"), p.click("#load")]);
    await p.waitForSelector("#backup");
  }
  const before = await rows(p);
  expect(before["test:1"]).toBe(7);
  expect(before["cardwrong:inner:3"]).toMatchObject({ errors: 1, tag: "line" });
  await p.click("[data-card-entry=review]");
  await p.selectOption("#filter1", { index: 5 });
  await p.click("#redo0");
  await p.waitForSelector("#opt0");
  const q = Object.values(await rows(p)).find((x) => x.source === "review");
  await p.click("#opt" + q.questions[0].options.indexOf(23));
  await p.click("#submit");
  await p.waitForSelector("#nextQ");
  const after = await rows(p);
  expect(after["cardwrong:inner:3"].level).toBe(1);
  for (const key of ["change:3:100000", "change:3:000001", "restore:square:30"])
    expect(after["cardwrong:" + key]).toEqual(before["cardwrong:" + key]);
});
