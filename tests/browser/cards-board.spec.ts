import { test, expect } from "@playwright/test";
import { rows, ready, start, place } from "./card-helper";
test("A06 four drafts and restart only square", async ({ page: p }) => {
  test.setTimeout(90000);
  await p.goto("/cards/");
  for (const [l, count] of [37, 16, 8, 2].entries()) {
    await start(p, l);
    await p.click("#all");
    for (let i = 0; i < count; i++) await place(p, 64 + i, i);
    await p.click("#leave");
  }
  await p.goto("/hant/cards/");
  await p.click("#ct-board");
  await p.selectOption("#layout", { index: 1 });
  await expect(p.locator("#continue")).toContainText("16/64");
  p.once("dialog", (d) => d.accept());
  await p.click("#new");
  await p.waitForSelector("#grade");
  const data = await rows(p);
  expect(
    ["king", "square", "circle", "palace"].map(
      (k) => data["carddraft:" + k].board.slots.filter(Boolean).length,
    ),
  ).toEqual([37, 0, 8, 2]);
});
test("A06 drag, keyboard, hints, undo, grade and corrections", async ({
  page: p,
}) => {
  await p.goto("/cards/");
  await start(p, 0, false);
  const cell = (n: number) => p.locator('[data-pos="' + n + '"]');
  await cell(8).dragTo(cell(0));
  await expect(cell(0).locator("svg")).toHaveCount(1);
  await p.click("#undo");
  await ready(p);
  await p.click("#hint");
  await ready(p);
  await cell(8).press("Enter");
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("Space");
  await ready(p);
  await expect(cell(1).locator("svg")).toHaveCount(1);
  await p.click("#undo");
  await ready(p);
  for (let i = 0; i < 8; i++) await place(p, i + 8, i);
  await p.click("#grade");
  await p.waitForSelector("#finish");
  const first = await rows(p);
  await place(p, 0, 1);
  expect(await rows(p)).toEqual(first);
  expect(
    Object.values(first).find((x) => x.attempts).attempts[0].assisted,
  ).toBe(true);
});

test("A06 full square, swapped Tai and Pi, late write cannot revive draft", async ({
  page: p,
  context,
}) => {
  test.setTimeout(90000);
  await p.goto("/cards/");
  await p.click("[data-layout=square]");
  const order = await p
    .locator("#hc-grid button")
    .evaluateAll((nodes) =>
      nodes.map((n) => Number(n.getAttribute("data-card"))),
    );
  expect([order[7], order[56]]).toEqual([11, 12]);
  [order[7], order[56]] = [order[56], order[7]];
  await start(p, 1);
  const pool = (await rows(p))["carddraft:square"].board.pool;
  await p.click("#all");
  for (let i = 0; i < 64; i++) await place(p, 64 + pool.indexOf(order[i]), i);
  const late = await context.newPage();
  await late.goto("/cards/");
  await late.click("#ct-resume");
  await late.click("#resume0");
  await p.bringToFront();
  await p.click("#grade");
  await expect(p.locator(".ct-score")).toContainText("62 / 64");
  await late.bringToFront();
  await place(late, 0, 1);
  await expect(late.locator("#retry")).toBeVisible();
  const data = await rows(p);
  expect(data["carddraft:square"]).toBeUndefined();
  expect(
    Object.keys(data)
      .filter((k) => k.startsWith("cardwrong:"))
      .sort(),
  ).toEqual(["cardwrong:restore:square:57", "cardwrong:restore:square:8"]);
});

test("A06 cancelling a drag by second pointer, resize or leaving the grid preserves the draft", async ({
  page: p,
}) => {
  await p.goto("/cards/");
  await start(p, 0, false);
  const before = await rows(p);
  for (const cancel of ["outside", "resize", "second"]) {
    const tile = p.locator('[data-pos="8"]');
    await tile.hover();
    await p.mouse.down();
    await p.locator('[data-pos="0"]').hover();
    await expect(p.locator(".ct-ghost")).toHaveCount(1);
    if (cancel === "resize")
      await p.setViewportSize({ width: 820, height: 850 });
    if (cancel === "second")
      await p.evaluate(() =>
        window.dispatchEvent(
          new PointerEvent("pointerdown", {
            pointerId: 20,
            pointerType: "touch",
            isPrimary: false,
          }),
        ),
      );
    if (cancel === "outside") await p.mouse.move(2, 2);
    await p.mouse.up();
    await expect(p.locator(".ct-ghost")).toHaveCount(0);
    await expect(p.locator("#undo")).toBeDisabled();
    expect(await rows(p)).toEqual(before);
  }
});
test("A06 touch, cross-group move, return, compare without writing and keyboard swap", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 850 },
  });
  const p = await ctx.newPage();
  await p.goto("/cards/");
  await start(p);
  await p.tap('[data-pos="64"]');
  await p.selectOption("#sp", { index: 1 });
  await ready(p);
  await p.tap('[data-pos="8"]');
  await ready(p);
  await p.tap('[data-pos="8"]');
  await p.tap("#take");
  await ready(p);
  const data = await rows(p);
  expect(data["carddraft:king"].board.slots.filter(Boolean)).toHaveLength(0);
  await p.click("#leave");
  await p.click("#ct-board");
  await p.selectOption("#level", { index: 0 });
  await p.click("#eight");
  await place(p, 8, 0);
  await place(p, 9, 1);
  const cell = p.locator('[data-pos="0"]');
  const old = await cell.locator("span").first().textContent();
  await cell.press("Enter");
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("Enter");
  expect(await p.locator('[data-pos="1"] span').first().textContent()).toBe(
    old,
  );
  expect(await rows(p)).toEqual(data);
  expect(
    await p.locator("#ct").evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await ctx.close();
});
