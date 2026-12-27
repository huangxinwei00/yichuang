import { test, expect } from "@playwright/test";
import { rows, ready, start, place, abort } from "./card-helper";
test("A08 two tabs, abort transaction and retry", async ({
  page: p,
  context,
}) => {
  await p.goto("/cards/");
  await start(p);
  const other = await context.newPage();
  await other.goto("/cards/");
  await other.click("#ct-resume");
  await other.click("#resume0");
  await place(p, 64, 0);
  await place(other, 65, 1);
  await expect(other.locator("#retry")).toBeVisible();
  expect(
    (await rows(p))["carddraft:king"].board.slots.filter(Boolean),
  ).toHaveLength(1);
  await other.close();
  await p.bringToFront();
  await p.click("#leave");
  await start(p, 0, false);
  for (let i = 0; i < 8; i++) await place(p, 8 + i, i);
  const before = await rows(p);
  await abort(p);
  await p.click("#grade");
  await p.waitForSelector("#retry");
  expect(await rows(p)).toEqual(before);
  await p.click("#retry");
  await p.waitForSelector("#finish");
  await ready(p);
  expect(Object.values(await rows(p)).filter((x) => x.done)).toHaveLength(1);
});
