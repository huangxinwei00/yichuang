import { test, expect } from "@playwright/test";
import { place, start, rows } from "./card-helper";
test("A12 neutral feedback, default mute, dark system and manual override, reset preserves runs", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Object.defineProperty(navigator, "vibrate", {
      value: (ms: number) => {
        (window as any).signals.push(ms);
        return true;
      },
    });
    (window as any).signals = [];
    Object.defineProperty(window, "AudioContext", {
      value: class {
        constructor() {
          throw Error("refused");
        }
      },
    });
  });
  await p.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await p.goto("/cards/");
  await p.click("#cg-prefs");
  await expect(p.locator("#cardSfx")).not.toBeChecked();
  await expect(p.locator("#cardHaptic")).not.toBeChecked();
  await p.selectOption("#cf-paper", { index: 4 });
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await p.emulateMedia({ colorScheme: "light" });
  await expect(p.locator("html")).toHaveAttribute("data-theme", "light");
  await p.selectOption("#cf-paper", { index: 2 });
  await p.emulateMedia({ colorScheme: "dark" });
  await expect(p.locator("html")).toHaveAttribute("data-theme", "green");
  await p.check("#cardSfx");
  await p.click("#cf-sample");
  await expect(p.locator("#cf-note")).toContainText("无法播放");
  await p.check("#cardHaptic");
  await p.click("#cf-close");
  await start(p, 0, false);
  const b = Object.values(await rows(p)).find((x) => x.board).board;
  await place(p, b.pool.indexOf(1) + 8, 0);
  await p.waitForTimeout(160);
  await place(p, b.pool.indexOf(3) + 8, 1);
  expect(await p.evaluate(() => (window as any).signals)).toEqual([16, 16]);
  await p.click("#leave");
  const before = await rows(p);
  await p.click("#cg-prefs");
  await p.click("#cf-reset");
  await p.click("#cf-close");
  expect(await rows(p)).toEqual(before);
  await p.reload();
  await expect(p.locator("html")).toHaveAttribute("data-theme", "green");
});
test("A12 absent vibration and 200 percent board on a narrow viewport", async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "vibrate", { value: undefined }),
  );
  await p.setViewportSize({ width: 360, height: 800 });
  await p.goto("/cards/");
  await p.click("#cg-prefs");
  await expect(p.locator("#cardHaptic")).toBeDisabled();
  await p.click("#cf-close");
  await p.click("#hc-view");
  for (let i = 0; i < 5; i++) await p.click("#hc-more");
  await expect(p.locator("#hc-scale")).toHaveText("200%");
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
