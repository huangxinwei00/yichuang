import { test, expect } from "@playwright/test";
test("A01 static bilingual deck and paths", async ({ browser, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const indexes = [];
  for (const lang of ["", "hant/"]) {
    const data = await (await request.get("/" + lang + "book.json")).json();
    indexes.push(
      data.map(({ id, b, url }: { id: number; b: string; url: string }) => [
        id,
        b,
        url,
      ]),
    );
    await page.goto("/" + lang + "cards/");
    expect(
      await page
        .locator("#hc-static a")
        .evaluateAll((links) => links.map((a) => a.getAttribute("href"))),
    ).toEqual(data.map((g: { url: string }) => "/" + lang + g.url));
    await expect(page.locator("#hc-static svg")).toHaveCount(64);
  }
  expect(indexes[0]).toEqual(indexes[1]);
  await context.close();
});
test("A12 image fallback and explicit flip", async ({ page }) => {
  await page.route("**/images/**", (r) => r.abort());
  await page.goto("/cards/");
  await page.locator('[data-card="3"]').click();
  await expect(page.locator("#hc-mark path")).toHaveCount(6);
  await expect(page.locator("#hc-front")).toBeVisible();
  const flip = page.locator("#hc-flip");
  await flip.press("Enter");
  await expect(flip).toBeFocused();
  await expect(page.locator("#hc-note")).toContainText("zhūn");
  await flip.press("Space");
  await expect(page.locator("#hc-art")).toBeHidden();
});
