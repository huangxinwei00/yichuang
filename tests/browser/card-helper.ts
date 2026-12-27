import { expect, type Page } from "@playwright/test";
export async function rows(p: Page) {
  return p.evaluate(
    () =>
      new Promise<Record<string, any>>((resolve, reject) => {
        const req = indexedDB.open("keyval-store");
        req.onsuccess = () => {
          const db = req.result,
            tx = db.transaction("keyval"),
            out: Record<string, any> = {};
          const c = tx.objectStore("keyval").openCursor();
          c.onsuccess = () => {
            const v = c.result;
            if (v) {
              out[String(v.key)] = String(v.key).startsWith("card")
                ? JSON.parse(v.value)
                : v.value;
              v.continue();
            }
          };
          tx.oncomplete = () => {
            db.close();
            resolve(out);
          };
          tx.onabort = () => reject();
        };
      }),
  );
}
export const ready = async (p: Page) => {
  await expect(p.locator("#ct[open]:not([inert])")).toBeVisible();
};
export async function start(p: Page, l = 0, full = true) {
  await p.click("#ct-board");
  await p.selectOption("#layout", { index: l });
  await p.click(full ? "#full" : "#eight");
  await p.waitForSelector("#grade");
  await ready(p);
}
export async function place(p: Page, i: number, j: number) {
  await p.click('[data-pos="' + i + '"]');
  await p.click('[data-pos="' + j + '"]');
  await ready(p);
}
export async function abort(p: Page) {
  await p.evaluate(() => {
    const orig = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const result = orig.apply(this, args);
      if (String(args[1]).startsWith("card")) {
        IDBObjectStore.prototype.put = orig;
        this.transaction.abort();
      }
      return result;
    };
  });
}
export async function wrong(p: Page, kind = 5) {
  await p.click('[data-card="3"]');
  await p.click("#ct-one");
  await p.selectOption("#kind", { index: kind });
  await p.click("#begin");
  await p.waitForSelector("#opt0");
  const run = Object.values(await rows(p)).find((r) => r.questions && !r.done);
  const target = kind === 5 ? 23 : 8;
  const j = run.questions[0].options.findIndex((x: number) => x !== target);
  await p.click("#opt" + (j < 0 ? 0 : j));
  await ready(p);
  await p.click("#submit");
  await p.waitForSelector("#nextQ");
}
