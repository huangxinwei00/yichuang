import { test, expect } from "@playwright/test";
import { rows } from "./card-helper";
import { engine } from "../../src/lib/card-practice";
import { empty, encode, fresh, rebuild } from "../../src/lib/card-records";
import { localDay } from "../../src/lib/card-progress";
test("A10 A11 study, 91 days archive, original task return and bilingual filters", async ({
  page: p,
}) => {
  test.setTimeout(65000);
  const e = engine(await (await p.request.get("/book.json")).json());
  const s = empty(),
    today = localDay();
  for (let i = 1; i <= 91; i++) {
    const task = { kind: "inner" as const, baseId: i === 1 ? 3 : 4 };
    const r = fresh("practice", "independent");
    r.rev = 2;
    r.done = true;
    r.updated -= 86400000 * i;
    r.questions = [e.question(task)];
    r.attempts = [
      {
        task,
        runId: r.runId,
        day: today - i,
        index: 0,
        submittedAt: r.updated,
        choice:
          i === 1
            ? r.questions[0].options.find((id) => id !== 23)!
            : e.answer(task),
        result: i === 1 ? "wrong" : "independent",
        assisted: false,
        difficulty: "independent",
        source: "practice",
      },
    ];
    s.runs.set(r.runId, r);
  }
  const content = JSON.stringify({
    v: 1,
    rows: [...encode(rebuild(s)), ["test:1", 6]],
  });
  p.on("dialog", (d) => d.accept());
  await p.goto("/me/");
  await p.setInputFiles("#file", {
    name: "archive.json",
    mimeType: "application/json",
    buffer: Buffer.from(content),
  });
  await Promise.all([p.waitForEvent("load"), p.click("#load")]);
  await p.click("#cg-open");
  await p.click("#month");
  await expect(p.locator("#month")).toBeFocused();
  await expect(p.locator("#cg-study .cg-bars button")).toHaveCount(30);
  const prior = await p.locator("#score4 summary").innerText();
  await p.click("#cg-tab1");
  await expect(p.locator(".cg-grid button")).toHaveCount(64);
  await p.click("#cg-tab3");
  await expect(p.locator(".cg-seals b")).toHaveCount(6);
  await p.click("#cg-tab2");
  await p.selectOption("#cg-type", { index: 5 });
  await p.locator("#cg-study details summary").first().click();
  await p.click("#redo0");
  await p.waitForSelector("#opt0");
  const x = Object.values(await rows(p)).find((r) => r.source === "review");
  await p.click("#opt" + x.questions[0].options.indexOf(23));
  await p.click("#submit");
  await p.click("#nextQ");
  await p.waitForURL("**/me/");
  await expect(p.locator("#redo0")).toBeFocused();
  await expect(p.locator("#cg-due")).toContainText("0");
  await p.click("#cg-lang");
  await p.waitForURL("**/hant/me/");
  await expect(p.locator("#cg-type")).toHaveValue("互卦");
  await p.click("#cg-lang");
  await p.waitForURL("**/me/");
  await p.click("#cg-tab0");
  await expect(p.locator("#month")).toHaveClass(/cg-main/);
  expect(await p.locator("#score4 summary").innerText()).toBe(prior);
  await p.click("#cg-history summary");
  for (let i = 0; i < 7; i++) await p.click("#olderNext");
  await expect(p.locator("#cg-log")).toContainText("8 / 8");
  await p.locator("#cg-log details").last().locator("summary").click();
  await expect(p.locator("#cg-log details").last()).toContainText(
    "独立正确率 1/1",
  );
  await expect(p.locator("#cg-log details").last()).toContainText("未计时");
  await p.click("#cg-backup");
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#backup"),
  ]);
  await Promise.all([p.waitForEvent("load"), p.click("#clear")]);
  await p.setInputFiles("#file", await file.path());
  await Promise.all([p.waitForEvent("load"), p.click("#load")]);
  const restored = await rows(p);
  expect(restored["test:1"]).toBe(6);
  expect(Object.values(restored).filter((v) => v.runId)).toHaveLength(92);
  expect(
    Object.values(restored).some((v) => v.attempts?.[0].day === today - 91),
  ).toBe(true);
});
