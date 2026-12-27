import { test, expect } from "@playwright/test";
import { rows, start, place, abort, wrong } from "./card-helper";
test("A11 backup conflict, explicit choice, cancel, repeat, encrypted recovery", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  p.on("dialog", (d) => d.accept());
  const backup = async (pass = "") => {
    await p.goto("/me/");
    await p.fill("#pass", pass);
    const [f] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#backup"),
    ]);
    return await f.path();
  };
  const file = async (path: string, replace = false) => {
    await p.setInputFiles("#file", path);
    await p.locator("#replace").setChecked(replace);
  };
  const load = async (id = "#load") => {
    await Promise.all([p.waitForEvent("load"), p.click(id)]);
    await p.waitForSelector("#backup");
  };
  await p.goto("/cards/");
  await wrong(p);
  await p.click("#nextQ");
  await start(p, 1);
  await p.click("#all");
  for (let i = 0; i < 37; i++) await place(p, 64 + i, i);
  const old = await backup();
  await p.goto("/cards/");
  await p.click("#ct-board");
  await p.selectOption("#layout", { index: 1 });
  await p.click("#new");
  await p.click("#all");
  for (let i = 0; i < 16; i++) await place(p, 64 + i, i);
  await p.goto("/me/");
  await file(old);
  const before = await rows(p);
  await p.click("#load");
  const dialog = p.locator("dialog[open]");
  await expect(dialog).toContainText("37/64");
  await expect(dialog).toContainText("16/64");
  await dialog.getByText("取消").click();
  expect(await rows(p)).toEqual(before);
  for (const i of [0, 1]) {
    await file(old);
    await p.click("#load");
    await dialog.locator("input").nth(i).check();
    await load("dialog[open] button[value=ok]");
    expect(
      (await rows(p))["carddraft:square"].board.slots.filter(Boolean),
    ).toHaveLength(i ? 37 : 16);
  }
  await file(old);
  await load();
  const encrypted = await backup("card-test");
  const prior = await rows(p);
  await file(old, true);
  await p.fill("#pass", "");
  await abort(p);
  await p.click("#load");
  await expect(p.locator("#msg")).toContainText("失败");
  expect(await rows(p)).toEqual(prior);
  await load("#clear");
  await file(encrypted, true);
  await p.fill("#pass", "card-test");
  await load();
  expect((await rows(p))["carddraft:square"]).toEqual(
    prior["carddraft:square"],
  );
  expect((await rows(p))["cardwrong:inner:3"]).toEqual(
    prior["cardwrong:inner:3"],
  );
});

test("A11 v1 migration, two conflicts require both choices, export to empty context", async ({
  browser,
  page: p,
}) => {
  p.on("dialog", (d) => d.accept());
  await p.goto("/me/");
  await p.setInputFiles("#file", {
    name: "old.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        v: 1,
        rows: [
          ["note:1", "旧版笔记"],
          ["test:1", 5],
        ],
      }),
    ),
  });
  await Promise.all([p.waitForEvent("load"), p.click("#load")]);
  await p.goto("/cards/");
  for (const l of [0, 1]) {
    await start(p, l);
    await place(p, 64, 0);
    await p.click("#leave");
  }
  const old = await rows(p);
  await p.goto("/me/");
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#backup"),
  ]);
  const path = await file.path();
  await p.goto("/cards/");
  for (const l of [0, 1]) {
    await p.click("#ct-board");
    await p.selectOption("#layout", { index: l });
    await p.click("#continue");
    await place(p, 65, 1);
    await p.click("#leave");
  }
  await p.goto("/me/");
  await p.setInputFiles("#file", path);
  await p.click("#load");
  const dialog = p.locator("dialog[open]");
  await expect(dialog.locator("fieldset")).toHaveCount(2);
  await dialog.locator("input[name=king]").first().check();
  await dialog.locator("button[value=ok]").click();
  await expect(dialog).toBeVisible();
  await dialog.locator("input[name=square]").last().check();
  await Promise.all([
    p.waitForEvent("load"),
    dialog.locator("button[value=ok]").click(),
  ]);
  const data = await rows(p);
  expect(data["carddraft:king"].board.slots.filter(Boolean)).toHaveLength(2);
  expect(data["carddraft:square"]).toEqual(old["carddraft:square"]);
  const ctx = await browser.newContext();
  const clean = await ctx.newPage();
  clean.on("dialog", (d) => d.accept());
  await clean.goto("/me/");
  await clean.setInputFiles("#file", path);
  await Promise.all([clean.waitForEvent("load"), clean.click("#load")]);
  const read = await rows(clean);
  for (const k of ["note:1", "test:1", "carddraft:king", "carddraft:square"])
    expect(read[k]).toEqual(old[k]);
  await ctx.close();
});
