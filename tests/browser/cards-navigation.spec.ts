import { test, expect } from "@playwright/test";
test("A05 all 128 reader links plus depth, mode and origin", async ({
  page,
  request,
}) => {
  test.setTimeout(90000);
  for (const lang of ["", "hant/"]) {
    const base = "/" + lang;
    const items = await (await request.get(base + "book.json")).json();
    for (const x of items) {
      const html = await (await request.get(base + x.url)).text();
      expect(html).toContain("data-to-cards");
      expect(html).toContain('href="' + base + 'cards/"');
      expect(html).toContain('data-id="' + x.id + '"');
    }
    await page.goto(base + items[2].url);
    for (let i = 0; i < 5; i++) {
      await page.selectOption("#mode", { index: i });
      await page.click('button[data-depth="' + (i % 3) + '"]');
      await page.click("[data-to-cards]");
      await expect(page.locator("#hc-name")).toHaveText("水雷屯");
      expect(new URL(page.url()).pathname).toBe(base + "cards/");
      expect(new URL(page.url()).search).toBe("");
      await page.click('[data-card="4"]');
      await page.click("#hc-source");
      await expect(page.locator("#reader")).toHaveAttribute(
        "data-depth",
        String(i % 3),
      );
      await expect(page.locator("#mode")).toHaveValue(String(i));
    }
    await page.click("[data-to-cards]");
    await page.click('[data-card="4"]');
    await page.click("#hc-read");
    await expect(page.locator("#reader")).toHaveAttribute("data-id", "4");
  }
});
test("catalog search survives explicit return, expired source ignored", async ({
  page,
}) => {
  await page.goto("/gua/");
  await page.waitForSelector("#matches", { state: "attached" });
  await page.fill("#filter", "屯");
  await page.click("[data-to-cards]");
  await page.click('#cards > .hc-links [href="/gua/"]');
  await expect(page.locator("#filter")).toHaveValue("屯");
  await page.evaluate(() =>
    sessionStorage.setItem(
      "gx:cards:/",
      JSON.stringify({ to: "cards", id: 3, expires: 1 }),
    ),
  );
  await page.goto("/cards/");
  await expect(page.locator("#hc-name")).toHaveText("乾为天");
});
test("declined web storage keeps exploration available", async ({ page }) => {
  await page.addInitScript(() => {
    for (const k of ["sessionStorage", "localStorage"])
      Object.defineProperty(window, k, {
        get() {
          throw new Error("blocked");
        },
      });
  });
  await page.goto("/cards/");
  await page.click('[data-card="3"]');
  await expect(page.locator("#hc-name")).toHaveText("水雷屯");
});
