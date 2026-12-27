import { test, expect, type Page } from "@playwright/test";
import { rows, ready } from "./card-helper";
import { engine } from "../../src/lib/card-practice";
import { empty, encode, fresh, rebuild } from "../../src/lib/card-records";
import { localDay } from "../../src/lib/card-progress";
async function answer(p: Page, i: number) {
  await p.waitForSelector("#opt0");
  const e = engine(await (await p.request.get("/book.json")).json());
  const r = Object.values(await rows(p)).find(
    (x) => x.source === "daily" && !x.done,
  );
  const q = r.questions[r.attempts.length];
  const id = e.answer(q.task);
  if (i === 6) await p.click("#help");
  await p.click(
    "#opt" +
      q.options.findIndex((n: number) => (i === 7 ? n !== id : n === id)),
  );
  await p.click("#submit");
  await p.waitForSelector("#nextQ");
}
test("A10 daily entry, frozen questions, eighth question resumes, first results survive", async ({
  page: p,
}) => {
  await p.goto("/cards/");
  await p.click("#cg-start");
  for (let i = 0; i < 7; i++) {
    await answer(p, i);
    await p.click("#nextQ");
  }
  await p.click("#pause");
  await p.click("#leave");
  await p.goto("/daily/");
  await expect(p.locator("#cg-start")).toContainText("8");
  await expect(p.locator("#thought")).toBeVisible();
  await p.click("#cg-start");
  await expect(p.locator("#ct-title")).toContainText("8 / 8");
  await answer(p, 7);
  await expect(p.locator(".ct-score")).toContainText("独立 6");
  await expect(p.locator("#ct-body")).toContainText("75%");
  await p.click("#nextQ");
  await p.waitForURL("**/daily/");
  await expect(p.locator("#cg-daily")).toContainText("75%");
  expect(
    Object.keys(await rows(p)).filter((k) => k.startsWith("cardday:")),
  ).toHaveLength(1);
});
test("A10 goal extension, no shrink, timer and settings pause", async ({
  page: p,
}) => {
  await p.goto("/cards/");
  await p.selectOption("#cg-goal", "4");
  await p.click("#cg-prefs");
  await p.check("#cardTimer");
  await p.click("#cf-close");
  await p.click("#cg-start");
  await p.waitForSelector("#cg-clock");
  await p.click("#opt0");
  await ready(p);
  await p.click("#cg-inprefs");
  await expect(p.locator("#opt0")).toHaveCount(0);
  await p.selectOption("#cardDensity", { index: 2 });
  await p.click("#cf-close");
  await p.click("#go");
  await expect(p.locator("#opt0")).toHaveAttribute("aria-pressed", "true");
  await p.click("#leave");
  await p.waitForSelector("#ct", { state: "hidden" });
  await p.selectOption("#cg-goal", "8");
  await p.click("#cg-add");
  await p.click("#go");
  await expect(p.locator("#ct-title")).toContainText("1 / 8");
  await p.click("#leave");
  await p.selectOption("#cg-goal", "4");
  await expect(p.locator("#cg-home")).toContainText("0 / 8");
});
test("A10 midnight submission is recorded on new day only", async ({
  page: p,
}) => {
  await p.clock.setFixedTime(new Date("2026-12-30T10:00:00"));
  await p.goto("/cards/");
  await p.click("#cg-start");
  await p.click("#opt1");
  await ready(p);
  await p.clock.setFixedTime(new Date("2026-12-31T10:00:00"));
  await p.click("#submit");
  await p.waitForSelector("#nextQ");
  const data = await rows(p);
  const old = Object.values(data).find((x) => x.tasks);
  expect(old.completed).toEqual([]);
  expect(
    Object.values(data).find((x) => x.source === "daily").attempts[0].day,
  ).toBe(old.day + 1);
});

test("A10 eight of twelve due tasks leave exactly four at their original dates", async ({
  page: p,
}) => {
  const e = engine(await (await p.request.get("/book.json")).json());
  const s = empty(),
    today = localDay();
  const r = fresh("practice", "independent");
  r.done = true;
  r.rev = 1;
  r.updated -= 86400000;
  for (let index = 0; index < 12; index++) {
    const task = { kind: "figure" as const, baseId: index + 1 };
    const q = e.question(task);
    r.questions.push(q);
    r.attempts.push({
      task,
      runId: r.runId,
      index,
      day: today - 1,
      submittedAt: r.updated,
      choice: q.options.find((id) => id !== task.baseId)!,
      source: r.source,
      difficulty: r.difficulty,
      assisted: false,
      result: "wrong",
    });
  }
  s.runs.set(r.runId, r);
  p.on("dialog", (d) => d.accept());
  await p.goto("/me/");
  await p.setInputFiles("#file", {
    name: "due.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ v: 1, rows: [...encode(rebuild(s))] }),
    ),
  });
  await Promise.all([p.waitForEvent("load"), p.click("#load")]);
  await p.goto("/cards/");
  await expect(p.locator("#cg-home")).toContainText("12 题待复习");
  await p.click("#cg-start");
  for (let i = 0; i < 8; i++) {
    await answer(p, 0);
    await p.click("#nextQ");
  }
  await expect(p.locator("#cg-home")).toContainText("8 / 8");
  await expect(p.locator("#cg-start")).toHaveText("继续复习");
  const data = Object.values(await rows(p));
  expect(data.filter((x) => x.due === today)).toHaveLength(4);
  expect(data.filter((x) => x.due === today + 3)).toHaveLength(8);
  await p.click("#cg-start");
  await expect(p.locator("#ct button[id^=redo]")).toHaveCount(4);
});
