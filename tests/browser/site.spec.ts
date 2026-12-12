import { test, expect } from "@playwright/test";
test("desktop and phone", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 920 });
    for (const route of [
      "",
      "gua/",
      "gua/01-qian/",
      "hant/gua/02-kun/",
      "search/",
      "practice/",
      "me/",
      "yizhuan/xici-shang/",
      "divine/",
      "atlas/",
      "stories/",
    ]) {
      await page.goto("/" + route);
      await page.evaluate(() => document.fonts.ready);
      if (!route)
        await page.screenshot({
          path: ".local/home" + width + ".jpg",
          animations: "disabled",
        });
      expect(
        await page.evaluate(() => document.body.scrollWidth),
        route,
      ).toBeLessThanOrEqual(width + 1);
    }
  }
  expect(errors).toEqual([]);
});
test("read, translate and save", async ({ page }) => {
  await page.goto("/gua/01-qian/");
  await expect(page.locator("h1")).toHaveText("乾为天");
  await expect(page.locator("#stories")).not.toContainText("\\n");
  expect(await page.locator("#stories section").first().locator("p").count()).toBeGreaterThanOrEqual(3);
  await page.locator("#theme").click();
  await page.selectOption("#mode", "3");
  await expect(page.locator("#text")).toHaveCSS("writing-mode", "vertical-rl");
  await page.locator("#language").click();
  await expect(page.locator("h1")).toHaveText("乾為天");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.selectOption("#mode", "1");
  await page.fill("#note", "sample");
  await page.click("#write");
  await page.waitForSelector("#saved:not(:empty)");
  await page.reload();
  await expect(page.locator("#note")).toHaveValue("sample");
  await page.locator("[data-answer=true]").click();
  await expect(page.locator(".quiz output")).toContainText("答對");
  await page.goto("/hant/yizhuan/xici-shang/");
  await expect(page.locator("article")).toContainText("玩其占");
  await expect(page.locator("article")).not.toContainText("玩其佔");
  await page.goto("/hant/gua/55-feng/");
  await expect(page.locator("#reader")).toContainText("日中見斗");
  await page.goto("/gua/03-zhun/");
  await expect(page.locator(".headline .mark")).toHaveAttribute(
    "aria-label",
    "自下而上：阳、阴、阴、阴、阳、阴",
  );
});
test("look up, change, cast", async ({ page }) => {
  await page.goto("/gua/");
  await page.fill("#filter", "111111");
  await expect(page.locator("#catalog a:visible")).toHaveCount(1);
  await page.fill("#filter", "坎上震下");
  await expect(page.locator("#catalog a:visible")).toHaveCount(1);
  await page.goto("/atlas/");
  await page.locator(".hex button").nth(2).click();
  await expect(page.locator("#result")).toContainText("天泽履");
  await page.locator('[data-pos="upper"]').click();
  await page.locator('[data-tr="000"]').click();
  await expect(page.locator("#result")).toContainText("地泽临");
  await page.goto("/divine/");
  for (const method of ["0", "1", "2", "3", "4"]) {
    await page.selectOption("#method", method);
    await page.click(+method < 2 ? "#auto" : "#run");
    await expect(page.locator("#result h2")).toBeVisible();
  }
  await page.goto("/me/");
  await expect(page.locator("#width")).toHaveValue("820px");
  await expect(page.locator("#leading")).toHaveValue("2");
  await page.selectOption("#width", "720px");
  expect(
    await page.evaluate(() =>
      document.documentElement.style.getPropertyValue("--width"),
    ),
  ).toBe("720px");
});
test("teaching, share image and offline", async ({ page, context }) => {
  await page.goto("/learn/");
  await page.locator('[data-step="3"]').click();
  await expect(page.locator('[data-stage="3"] svg')).toHaveCount(8);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.goto("/gua/01-qian/");
  const download = page.waitForEvent("download");
  await page.click("#share");
  expect((await download).suggestedFilename()).toBe("guanxiang.png");
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("h1")).toHaveText("乾为天");
});
