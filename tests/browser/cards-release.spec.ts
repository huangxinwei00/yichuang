import { start, place, rows, wrong } from "./card-helper";
import { test, expect } from "@playwright/test";
const prefix = (process.env.BASE_PATH || "/").replace(/\/?$/, "/");
test("A13 cards scope, packages and offline navigation", async ({
  page,
  context,
  request,
}) => {
  test.setTimeout(90000);
  if (prefix !== "/") expect((await request.get("/cards/")).status()).toBe(404);
  // Seed an earlier release before any page registers the new worker.
  await page.goto(prefix + "packs.json");
  const old = await page.evaluate(async (base) => {
    const key = "guanxiang:" + location.origin + base + ":previous:3";
    const cache = await caches.open(key);
    await cache.put(base + "cards/", new Response("expired"));
    return key;
  }, prefix);
  const outside: string[] = [];
  const origin = new URL(page.url()).origin;
  context.on("request", (req) => {
    const u = new URL(req.url());
    if (/^https?:$/.test(u.protocol) && u.origin !== origin)
      outside.push(u.href);
  });
  await page.goto(prefix + "cards/");
  await expect(page.locator("#hc-live")).toBeVisible();
  const packs = await page.evaluate(async (base) => {
    const reg = await navigator.serviceWorker.ready;
    const data = await (await fetch(base + "packs.json")).json();
    return { scope: new URL(reg.scope).pathname, tools: data.packs[3].files };
  }, prefix);
  await expect
    .poll(() => page.evaluate(() => caches.keys()))
    .not.toContain(old);
  expect(packs.scope).toBe(prefix);
  expect(packs.tools).toEqual(
    expect.arrayContaining(["./cards/", "./hant/cards/"]),
  );
  async function install(index: number) {
    await page.evaluate(
      async ({ base, index }) => {
        const reg = await navigator.serviceWorker.ready;
        const { packs, version } = await (
          await fetch(base + "packs.json")
        ).json();
        const cache = await caches.open(
          "guanxiang:" + reg.scope + ":" + version + ":" + index,
        );
        await cache.addAll(
          packs[index].files.map((f: string) => new URL(f, reg.scope).href),
        );
      },
      { base: prefix, index },
    );
  }
  await install(3);
  await context.setOffline(true);
  for (const lang of ["", "hant/"]) {
    await page.goto(prefix + lang + "cards/");
    await page.click('[data-card="3"]');
    await page.click("[data-op=inner]");
    await page.click("#hc-end");
    await expect(page.locator("#hc-target")).toHaveText(
      lang ? "山地剝" : "山地剥",
    );
    await page.click("#hc-read");
    await expect(page.locator("#hc-notice")).not.toBeEmpty();
  }
  await page.click("#ct-one");
  await page.selectOption("#kind", { index: 1 });
  await page.click("#begin");
  await page
    .locator("#ct .ct-options button")
    .filter({ hasText: "屯" })
    .click();
  await page.click("#submit");
  await page.click("#nextQ");
  const recognition = Object.values(await rows(page)).find(
    (x) => x.source === "practice",
  );
  expect(recognition.attempts[0]).toMatchObject({
    task: { kind: "figure", baseId: 3 },
    result: "independent",
  });
  await start(page, 0, false);
  for (let i = 0; i < 8; i++) await place(page, i + 8, i);
  await page.click("#grade");
  await page.click("#finish");
  await wrong(page);
  const saved = await rows(page);
  expect(saved["cardwrong:inner:3"].errors).toBe(1);
  await page.reload();
  await page.waitForSelector("#ct-review");
  expect((await rows(page))["cardwrong:inner:3"]).toEqual(
    saved["cardwrong:inner:3"],
  );
  // A new calendar day must carry the original question through offline study.
  const tomorrow = new Date(Date.now() + 86400000);
  await page.clock.setFixedTime(tomorrow);
  await page.goto(prefix + "me/");
  await page.click("#cg-open");
  await page.click("#cg-due");
  const item = page
    .locator("#cg-study details")
    .filter({ hasText: "互卦 · 水雷屯" })
    .first();
  await item.locator("summary").click();
  await item.locator("button").first().click();
  await page.waitForSelector("#opt0");
  const run = Object.values(await rows(page)).find(
    (x) => x.source === "review",
  );
  await page.click("#opt" + run.questions[0].options.indexOf(23));
  await page.click("#submit");
  await page.click("#nextQ");
  await page.waitForSelector("#cg-study");
  expect((await rows(page))["cardwrong:inner:3"].level).toBe(1);
  await page.click("#cg-tab0");
  await expect(page.locator("#cg-study .cg-bars button")).toHaveCount(7);
  await page.goto(prefix + "hant/cards/");
  await page.click('[data-card="3"]');
  await context.setOffline(false);
  await install(1);
  await context.setOffline(true);
  await page.click("#hc-read");
  await expect(page.locator("#reader")).toHaveAttribute("data-id", "3");
  expect(outside).toEqual([]);
});
