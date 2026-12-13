function oneEdit(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) return oneEdit(b, a);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + (a.length === b.length ? 1 : 0)) === b.slice(i + 1);
}
export async function enhance(base: string, hant: boolean) {
  const input = document.querySelector<HTMLInputElement>("#filter")!,
    full = !!document.querySelector("#other");
  const entries = [
    ...document.querySelectorAll<HTMLAnchorElement>("[data-find]"),
  ];
  const hints = document.createElement("datalist");
  hints.id = "matches";
  input.setAttribute("list", "matches");
  const box = document.createElement("div");
  box.className = "row searchHints";
  input.after(box, hints);
  const log = document.createElement("div");
  log.className = "row searchHints";
  box.after(log);
  function run(v: string) {
    input.value = v;
    input.dispatchEvent(new Event("input"));
  }
  function tags(parent: HTMLElement, words: string[]) {
    for (const word of words) {
      const btn = document.createElement("button");
      btn.className = "btn";
      btn.textContent = word;
      btn.onclick = () => run(word);
      parent.append(btn);
    }
  }
  let history: string[] = [];
  try {
    const a = JSON.parse(localStorage.recent || "[]");
    if (Array.isArray(a))
      history = a.filter((s) => typeof s === "string").slice(0, 8);
  } catch {}
  function recent() {
    log.replaceChildren();
    if (localStorage.searchLog !== "off") {
      tags(log, history);
      const del = document.createElement("button");
      del.textContent = hant ? "清除歷史" : "清除历史";
      del.onclick = () => {
        history = [];
        delete localStorage.recent;
        recent();
      };
      log.append(del);
    }
  }
  function remember() {
    const v = input.value.trim().slice(0, 60);
    if (!v || !full || localStorage.searchLog === "off") return;
    history = [v, ...history.filter((x) => x !== v)].slice(0, 8);
    localStorage.recent = JSON.stringify(history);
    recent();
  }
  if (full) {
    tags(
      box,
      hant
        ? ["乾", "潛龍勿用", "創業", "天行健", "中孚"]
        : ["乾", "潜龙勿用", "创业", "天行健", "中孚"],
    );
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = localStorage.searchLog !== "off";
    toggle.onchange = () => {
      localStorage.searchLog = toggle.checked ? "on" : "off";
      recent();
    };
    const label = document.createElement("label");
    label.append(toggle, hant ? " 記錄搜尋" : " 记录搜索");
    box.append(label);
    recent();
    input.onchange = remember;
  }
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[，。；、：\s]/g, "");
  const items = entries.map((el) => ({
    el,
    key: new URL(el.href).pathname.slice(base.length),
    name: el.querySelector("span")?.textContent || el.textContent?.trim(),
    text: normalize(el.dataset.find || ""),
  }));
  const catalog = document.getElementById("catalog");
  function filter() {
    const q = normalize(input.value);
    if (!full && q && catalog && ["1", "2"].includes(catalog.dataset.layout || "")) {
      catalog.dataset.layout = "0";
      document
        .querySelectorAll<HTMLElement>("[data-view]")
        .forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.view === "0")));
      const wheel = document.querySelector<HTMLElement>(".wheelTools");
      if (wheel) wheel.hidden = true;
      const hint = document.getElementById("hint");
      if (hint) hint.textContent = "";
    }
    hints.replaceChildren();
    const visible = items.filter((x) => {
      const matched = !q || x.text.includes(q);
      x.el.hidden = !matched;
      return matched;
    });
    if (!visible.length && q.length > 2 && /^[a-z]+$/.test(q))
      for (const x of items) {
        const py = x.key.match(/gua\/\d+-(\w+)/)?.[1];
        if (py && oneEdit(py, q)) {
          x.el.hidden = false;
          visible.push(x);
        }
      }
    for (const x of visible.slice(0, 6))
      hints.append(new Option(x.name || "", x.name || ""));
    document.getElementById("count")!.textContent =
      !full && !q ? "" : visible.length + (hant ? " 條結果" : " 条结果");
  }
  input.addEventListener("input", filter);
  if (input.value) filter();
  if (full) {
    await Promise.all(
      ["gua", "wings", "library"].map(async (part) => {
        try {
          const idx = await fetch(base + "search/" + part + ".json").then((r) =>
            r.json(),
          );
          for (const x of items)
            if (idx[x.key]) x.text += normalize(idx[x.key]);
          if (input.value) filter();
        } catch {
          /* embedded text remains searchable offline */
        }
      }),
    );
  }
}
