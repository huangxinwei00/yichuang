import { test, expect } from "@playwright/test";
test("末卦、注疏、选文批注和本地生词", async ({ page }) => {
  await page.goto("/gua/");
  await page.locator('[data-view="3"]').click();
  await expect(page.locator("#catalog a:visible")).toHaveCount(64);
  await page.locator("#catalog a").last().click();
  await expect(page.locator("h1")).toContainText("火水未济");
  await expect(page.locator("#stories section")).toHaveCount(2);
  await expect(page.locator("#reader blockquote")).toHaveCount(1);
  await expect(page.locator("#reader")).toContainText("王弼《周易注》");
  await expect(
    page.locator('#reader a[href*="/scholars/wangbi/work/"]'),
  ).toHaveCount(1);
  await page.waitForSelector(".selectionBar", { state: "attached" });
  await page
    .locator("#text .classic")
    .first()
    .evaluate((p) => {
      const r = new Range();
      r.selectNodeContents(p);
      getSelection()!.removeAllRanges();
      getSelection()!.addRange(r);
    });
  await expect(page.locator(".selectionBar")).toBeVisible();
  await page.evaluate(() => getSelection()!.removeAllRanges());
  await expect(page.locator(".selectionBar")).toBeHidden();
  await page
    .locator("#text .classic")
    .first()
    .evaluate((p) => {
      const r = new Range();
      r.selectNodeContents(p);
      getSelection()!.removeAllRanges();
      getSelection()!.addRange(r);
    });
  await page.fill("#annotation", "复习笔记");
  await page.click('[data-color="1"]');
  await expect(page.locator("#marks textarea")).toHaveValue("复习笔记");
  await page.reload();
  await expect(page.locator("#marks textarea")).toHaveValue("复习笔记");
  await page.goto("/wiki/term-1/");
  await page.click("[data-word]");
  await expect(page.locator("[data-word]")).toHaveText("✓");
  await page.goto("/me/");
  await page.click("#words");
  await expect(page.locator("#wordcard")).toContainText("阴阳");
  await page.selectOption("#kind", "mark");
  await expect(page.locator("#records section:visible")).toHaveCount(1);
});
test("课程、题型、诵读计划与每日推荐", async ({ page }) => {
  await page.goto("/learn/12/");
  await page.click("#completeLesson");
  await page.locator('[href*="?lesson=12"]').click();
  await expect(page.locator("#chapterPick")).toHaveValue("11");
  await page.locator(".option").first().click();
  await page.click("#next");
  await expect(page.locator("#exam")).toContainText("归魂");
  for (const i of [1, 2, 3, 4, 5, 6, 7, 8]) {
    await page.click(`[data-test="${i}"]`);
    if (i === 7) {
      await page.fill("#gap", "试");
      await page.click("#submit");
    } else await page.locator(".option").first().click();
    await expect(page.locator("#next")).toBeVisible();
  }
  await page.goto("/recite/");
  await page.selectOption("#plan", { label: "5" });
  await page.click("#answer");
  await page.fill("#draft", await page.locator("#prompt").innerText());
  await page.click("#compare");
  await expect(page.locator("#notice")).toContainText("正确");
  await page.click("#known");
  await expect(page.locator("#pace")).toContainText("1 / 5");
  await page.reload();
  await expect(page.locator("#pace")).toContainText("1 / 5");
  await page.goto("/daily/");
  await expect(page.locator("#shareDay")).toBeVisible();
});
test("图谱、分步大衍、纳甲和私人日记", async ({ page }) => {
  await page.goto("/hant/atlas/");
  await page.click('[data-chart="1"]');
  await expect(page.locator(".compass").nth(1)).toBeVisible();
  await page.locator('[data-phase="1"]').press("Enter");
  await expect(page.locator("#phases")).toContainText("木生火");
  await page.goto("/divine/");
  await page.fill("#question", "PRIVATE123");
  await page.selectOption("#method", "1");
  await page.click("#once");
  await expect(page.locator("#rolling")).toContainText("第1变");
  await page.click("#auto");
  await page.click("#result summary");
  await expect(page.locator("#result tbody tr")).toHaveCount(6);
  await page.click("#journal");
  await expect(page.locator("#journal")).toHaveText("✓");
  await page.goto("/me/");
  await expect(page.locator('[data-kind="journal"] textarea')).toHaveValue(
    /PRIVATE123/,
  );
  expect(page.url()).not.toContain("PRIVATE123");
});
test("离线包下载后打开从未访问的卦页", async ({ page, context }) => {
  await page.goto("/me/");
  const pack = page.getByRole("button", { name: /卦辞与译注/ });
  await pack.click();
  await expect(pack).toContainText("×", { timeout: 20000 });
  await context.setOffline(true);
  await page.goto("/gua/55-feng/");
  await expect(page.locator("h1")).toContainText("雷火丰");
  await expect(page.locator("#text .meaning").first()).not.toBeEmpty();
});
test("加密备份在清空后恢复笔记和偏好", async ({ page }) => {
  await page.goto("/gua/01-qian/");
  await page.fill("#note", "竹简 notebook");
  await page.click("#write");
  await expect(page.locator("#saved")).toContainText("已保存");
  await page.goto("/me/");
  await page.selectOption("#width", "720px");
  await page.fill("#pass", "test-passphrase");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#backup"),
  ]);
  const path = await file.path();
  page.on("dialog", (dialog) => dialog.accept());
  await Promise.all([page.waitForEvent("load"), page.click("#clear")]);
  await expect(page.locator("#width")).toHaveValue("820px");
  await page.setInputFiles("#file", path);
  await page.fill("#pass", "wrong");
  await page.click("#load");
  await expect(page.locator("#msg")).toContainText("失败");
  await page.fill("#pass", "test-passphrase");
  await page.check("#replace");
  await Promise.all([page.waitForEvent("load"), page.click("#load")]);
  await expect(page.locator("#width")).toHaveValue("720px");
  await expect(page.locator("#records textarea")).toHaveValue("竹简 notebook");
});
test("移动端和横屏、搜索、名句分享与音频", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [
    [360, 800],
    [844, 390],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    for (const url of [
      "quotes/",
      "history/",
      "hant/learn/12/",
      "hant/gua/64-weiji/",
      "recite/",
      "wiki/",
      "atlas/",
    ]) {
      await page.goto("/" + url);
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(() => document.body.scrollWidth),
        url,
      ).toBeLessThanOrEqual(width + 1);
    }
  }
  await page.goto("/search/");
  await page.waitForSelector(".searchHints button");
  await page.fill("#filter", "小狐汔济");
  await expect(page.locator("#catalog a:visible")).toHaveCount(1);
  await page.locator("#filter").blur();
  expect(page.url()).not.toContain("?");
  await page.fill("#filter", "weijj");
  await expect(page.locator("#catalog a:visible")).toHaveCount(1);
  await page.goto("/quotes/");
  await expect(page.locator("[data-quote]")).toHaveCount(64);
  await Promise.all([
    page.waitForEvent("download"),
    page.locator("[data-quote]").last().click(),
  ]);
  await page.goto("/me/");
  await page.click(".sound summary");
  await page.selectOption("#sound", "stream");
  await expect
    .poll(() => page.locator("audio").evaluate((a) => a.readyState))
    .toBeGreaterThan(1);
  await page.selectOption("#sound", "");
  await page.selectOption("#paper", "green");
  await page.click("#theme");
  await expect(page.locator("#paper")).toHaveValue("dark");
  await page.click("#theme");
  await expect(page.locator("#paper")).toHaveValue("green");
  await page.click("#motionSetting");
  await expect(page.locator("#motion")).toHaveValue(
    await page.evaluate(() => document.documentElement.dataset.motion!),
  );
  await page.goto("/hant/gua/31-xian/");
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    "content",
    "山上有澤，咸；君子以虛受人。",
  );
  expect(errors).toEqual([]);
});
test("离线音频分段请求与删除", async ({ page, context }) => {
  await page.goto("/me/");
  const pack = page.getByRole("button", { name: /音乐与环境音/ });
  await pack.click();
  await expect(pack).toContainText("×");
  await context.setOffline(true);
  const request = () =>
    page.evaluate(async () => {
      const r = await fetch("/audio/rain.wav", {
        headers: { Range: "bytes=0-3" },
      });
      return [r.status, await r.text()];
    });
  expect(await request()).toEqual([206, "RIFF"]);
  await pack.click();
  await expect(pack).toContainText("↓");
  expect((await request())[0]).toBe(503);
});
test("省流图包断点续传，断网读取另一分辨率", async ({ page, context }) => {
  await page.goto("/me/");
  const pack = page.getByRole("button", { name: /省流图/ });
  await expect(pack).toBeVisible();
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    const { version, packs } = await (await fetch("/packs.json")).json();
    const cache = await caches.open(
      "guanxiang:" + reg.scope + ":" + version + ":6",
    );
    await cache.addAll(
      packs[6].files.slice(0, 6).map((f: string) => new URL(f, reg.scope)),
    );
  });
  await page.reload();
  await expect(pack).toContainText("6/192");
  await pack.click();
  await expect(pack).toContainText("×", { timeout: 20000 });
  await context.setOffline(true);
  const widths = await page.evaluate(async () =>
    Promise.all(
      ["/images/63b.webp", "/images/63b-sm.webp"].map(
        async (url) =>
          (await createImageBitmap(await (await fetch(url)).blob())).width,
      ),
    ),
  );
  expect(widths).toEqual([420, 420]);
});
test("朗读仅选择本地语音，手动停止后恢复环境音", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {},
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () =>
          [false, true].map((localService) => ({
            localService,
            name: String(localService),
            voiceURI: String(localService),
            lang: "zh-CN",
          })),
        addEventListener() {},
        cancel() {},
        speak(u: SpeechSynthesisUtterance) {
          document.body.dataset.spoken = u.voice?.name;
        },
      },
    });
  });
  await page.goto("/gua/01-qian/");
  await page.click(".sound summary");
  await expect(page.locator("#voice option")).toHaveCount(2);
  await page.selectOption("#sound", "rain");
  await expect
    .poll(() => page.locator("audio").evaluate((a) => a.paused))
    .toBe(false);
  await page.click("#speech");
  await expect(page.locator("body")).toHaveAttribute("data-spoken", "true");
  await expect
    .poll(() => page.locator("audio").evaluate((a) => a.paused))
    .toBe(true);
  await page.click("#speech");
  await expect
    .poll(() => page.locator("audio").evaluate((a) => a.paused))
    .toBe(false);
});
