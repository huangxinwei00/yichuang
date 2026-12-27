import { test, expect } from "@playwright/test";
import { rows, ready } from "./card-helper";
test("A07 focus, challenge, freeze options, pause, answer once", async ({
  page: p,
}) => {
  await p.goto("/cards/");
  await p.click('[data-card="3"]');
  await p.click("#ct-one");
  await p.selectOption("#level", { index: 2 });
  await p.selectOption("#kind", { index: 5 });
  await p.click("#begin");
  await p.waitForSelector("#opt0");
  expect(await p.locator("#ct").innerHTML()).not.toContain("剥");
  await expect(p.locator("#ct .ct-options svg")).toHaveCount(3);
  await p.click("#opt1");
  await ready(p);
  await p.keyboard.press("Escape");
  await expect(p.locator("#opt1")).toHaveCount(0);
  await p.click("#go");
  await p.click("#screen");
  await expect(p.locator("#opt1")).toHaveAttribute("aria-pressed", "true");
  await p.reload();
  await p.click("#ct-resume");
  await p.click("#resume0");
  await expect(p.locator("#opt1")).toHaveAttribute("aria-pressed", "true");
  await p.locator("#submit").evaluate((el: HTMLButtonElement) => {
    el.click();
    el.click();
  });
  await p.waitForSelector("#nextQ");
  const r = Object.values(await rows(p)).filter((x) => x.attempts);
  expect(r).toHaveLength(1);
  expect(r[0].attempts).toHaveLength(1);
  await p.click("#flipAnswer");
  await expect(p.locator("#afterQ")).not.toBeEmpty();
  await p.click("#showSteps");
  await expect(p.locator("#afterQ")).toContainText("二 → 初");
  await p.click("#nextQ");
  await expect(p.locator("#hc-name")).toBeVisible();
});
test("A08 blocked database offers temporary practice", async ({ page: p }) => {
  await p.addInitScript(() =>
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw Error("denied");
      },
    }),
  );
  await p.goto("/cards/");
  await p.click("#ct-mixed");
  await p.click("#begin");
  await p.click("#opt0");
  await p.click("#submit");
  await expect(p.locator("#ct-status")).toContainText("未保存");
  await expect(p.locator("#nextQ")).toBeVisible();
});

test("A07 background pause, traditional resume and mixed practice settlement", async ({
  page: p,
}) => {
  await p.goto("/cards/");
  await p.click("#ct-mixed");
  await p.click("#begin");
  await p.click("#opt2");
  await ready(p);
  const initial = Object.values(await rows(p)).find((x) => x.questions);
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(p.locator("#go")).toBeVisible();
  await expect(p.locator("#ct svg")).toHaveCount(0);
  await p.goto("/hant/cards/");
  await p.click("#ct-resume");
  await p.click("#resume0");
  await expect(p.locator("#opt2")).toHaveAttribute("aria-pressed", "true");
  for (let i = 0; i < 8; i++) {
    if (i > 0) await p.click("#opt0");
    await p.click("#submit");
    await p.waitForSelector("#nextQ");
    if (i !== 7) await p.click("#nextQ");
  }
  await expect(p.locator(".ct-score")).toBeVisible();
  const final = (await rows(p))["cardrun:" + initial.runId];
  expect(final.questions).toEqual(initial.questions);
  expect(final.attempts).toHaveLength(8);
  expect(final.done).toBe(true);
});
