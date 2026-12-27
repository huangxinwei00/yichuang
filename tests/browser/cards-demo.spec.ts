import { test, expect } from "@playwright/test";
test("A04 cancel stale animation, guess, source mapping and moving lines", async ({
  page,
}) => {
  await page.goto("/cards/");
  const choose = (op: string) => page.click('[data-op="' + op + '"]');
  await page.click('[data-card="3"]');
  await choose("inner");
  await page.click('[data-card="4"]');
  await page.waitForTimeout(1300);
  await expect(page.locator("#hc-target")).toHaveText("？");
  await page.click('[data-card="3"]');
  await page.click("#hc-step");
  await expect(page.locator("#hc-explain")).toContainText("二、三、四");
  await page.click("#hc-step");
  await expect(page.locator("#hc-explain")).toContainText("三、四、五");
  await expect(page.locator("#hc-target")).toHaveText("山地剥");
  await page.check("#hc-guess");
  await choose("reverse");
  await expect(page.locator("#hc-result")).toBeEmpty();
  await page.selectOption("#hc-answer", "4");
  await page.click("#hc-show");
  await expect(page.locator("#hc-verdict")).toHaveText("猜对了");
  await page.uncheck("#hc-guess");
  await choose("change");
  await expect(page.locator("#hc-explain")).toContainText("未选");
  for (let i = 5; i >= 0; i--) {
    await page.locator("#hc-lines button").nth(i).click();
    if (i === 5) await expect(page.locator("#hc-target")).toHaveText("水地比");
  }
  await expect(page.locator("#hc-target")).toHaveText("火风鼎");
  await page.click("#hc-use");
  await expect(page.locator("#hc-name")).toHaveText("火风鼎");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.click('[data-card="1"]');
  await choose("reverse");
  await expect(page.locator("#hc-explain")).toContainText(
    "初与上、二与五、三与四互换",
  );
  await expect(page.locator("#hc-target")).toHaveText("乾为天");
  await page.click('[data-card="50"]');
  await choose("opposite");
  await expect(page.locator("#hc-target")).toHaveText("水雷屯");
});
