import { test, expect } from "@playwright/test";
test.use({ hasTouch: true });
test("A03 cross-layout selection, keyboard, rotation, zoom and eight slots", async ({
  page,
}) => {
  await page.goto("/cards/");
  await page.locator('[data-card="2"]').focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  for (const [i, key] of ["king", "square", "circle", "palace"].entries()) {
    await page
      .locator('[data-layout="' + key + '"]')
      .first()
      .click();
    await expect(page.locator("#hc-grid [aria-pressed=true]")).toHaveAttribute(
      "data-slot",
      String([3, 30, 36, 43][i]),
    );
    if (i === 2) {
      const overlaps = () =>
        page.locator("#hc-grid button").evaluateAll((tiles) => {
          const boxes = tiles.map((el) => el.getBoundingClientRect());
          return boxes.some((a, i) =>
            boxes
              .slice(i + 1)
              .some(
                (b) =>
                  a.left < b.right &&
                  b.left < a.right &&
                  a.top < b.bottom &&
                  b.top < a.bottom,
              ),
          );
        });
      expect(await overlaps()).toBe(false);
      await page.click("#hc-right");
      expect(await overlaps()).toBe(false);
      await page.click("#hc-more");
      await page.click("#hc-reset");
      await expect(page.locator(".hc-opposite")).toHaveAttribute(
        "data-card",
        "50",
      );
    }
  }
  for (const width of [390, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 880 });
    await expect(page.locator("[data-card]")).toHaveCount(
      width <= 820 ? 8 : 64,
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.setViewportSize({ width: 390, height: 830 });
  await page.tap("#hc-next");
  await page.tap("#hc-locate");
  await expect(page.locator('[data-card="3"]')).toBeFocused();
  await page.tap('[data-card="3"]');
  await expect(page.locator("#hc-detail")).toBeFocused();
  await page.tap("#hc-jump");
  await expect(page.locator("#hc-demo")).toBeFocused();
  await page.tap("#hc-return");
  await expect(page.locator('[data-card="3"]')).toBeFocused();
  await page.tap("#hc-view");
  for (const theme of ["light", "white", "green", "dark"]) {
    await page.evaluate(
      (t) => (document.documentElement.dataset.theme = t),
      theme,
    );
    await page.tap("#hc-more");
    await expect(page.locator("#hc-mark")).toBeVisible();
  }
  await page.tap("#hc-more");
  await expect(page.locator("#hc-scale")).toHaveText("200%");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await expect(page.locator("#hc-name")).toHaveText("水雷屯");
});
