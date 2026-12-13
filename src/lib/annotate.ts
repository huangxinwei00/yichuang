import { entries, set, del } from "idb-keyval";
export async function attach(route: string, hant: boolean, day: number) {
  const container = document.querySelector<HTMLElement>("#text,#wingText")!;
  const prefix = "mark:" + route + "#" + document.documentElement.lang + "#";
  const text = (s: string, h: string) => (hant ? h : s);
  const panel = document.createElement("details");
  panel.className = "panel";
  panel.innerHTML =
    "<summary>" +
    text("划线与批注", "劃線與批註") +
    "</summary><small>" +
    text(
      "在正文拖选文字后选择颜色。笔记仅保存在本机，简繁选区分别记录。",
      "在正文拖選文字後選擇顏色。筆記僅保存在本機，簡繁選區分別記錄。",
    ) +
    '</small><div id="marks"></div>';
  container.after(panel);
  const bar = document.createElement("div");
  bar.className = "selectionBar row";
  bar.hidden = true;
  bar.innerHTML =
    '<input id="annotation" maxlength="1000" placeholder="' +
    text("批注（可选）", "批註（可選）") +
    '">' +
    ["gold", "jade", "red"]
      .map(
        (x, i) =>
          '<button class="ink-' +
          x +
          '" data-color="' +
          i +
          '">' +
          ["金", "青", "朱"][i] +
          "</button>",
      )
      .join("") +
    '<button id="quote">' +
    text("分享选句", "分享選句") +
    '</button><button id="dismiss" aria-label="关闭">×</button>';
  document.body.append(bar);
  const paragraphs = [
    ...container.querySelectorAll<HTMLParagraphElement>("p.classic,p.meaning"),
  ];
  const input = bar.querySelector("input")!;
  let selection: Range | undefined,
    interacting = false;
  bar.addEventListener("pointerdown", () => {
    interacting = true;
    setTimeout(() => (interacting = false), 250);
  });
  const hideBar = () => {
    selection = undefined;
    bar.hidden = true;
    input.value = "";
  };
  const prepare = () => {
    const sel = window.getSelection();
    if (!sel?.rangeCount || sel.isCollapsed) {
      if (!bar.hidden && !interacting && !bar.contains(document.activeElement))
        hideBar();
      return;
    }
    const range = sel.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      if (!bar.hidden && !interacting && !bar.contains(document.activeElement))
        hideBar();
      return;
    }
    selection = range.cloneRange();
    bar.hidden = false;
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !bar.hidden) close();
  });
  container.addEventListener("pointerup", () => setTimeout(prepare, 40));
  container.addEventListener("keyup", prepare);
  document.addEventListener("selectionchange", () => {
    if (!interacting && !bar.contains(document.activeElement)) prepare();
  });
  function close() {
    hideBar();
    getSelection()?.removeAllRanges();
  }
  document.getElementById("dismiss")!.onclick = close;
  document.getElementById("quote")!.onclick = async () => {
    if (!selection) return;
    const quote = selection.toString();
    close();
    await (await import("./extras")).shareCard(undefined, quote);
  };
  function offset(p: HTMLElement, r: Range, start: boolean) {
    const a = r.cloneRange();
    a.selectNodeContents(p);
    const node = start ? r.startContainer : r.endContainer;
    if (!p.contains(node)) return start ? 0 : p.textContent!.length;
    a.setEnd(node, start ? r.startOffset : r.endOffset);
    return a.toString().length;
  }
  const marks = document.getElementById("marks")!;
  async function paint() {
    const colors: Range[][] = [[], [], []];
    marks.replaceChildren();
    for (const [key, v] of await entries<string, string>()) {
      if (!key.startsWith(prefix) || typeof v !== "string") continue;
      try {
        const [meta, quote, ...notes] = v.split("\n"),
          { color, parts } = JSON.parse(meta);
        const row = document.createElement("section");
        row.className = "panel";
        row.textContent = quote;
        const current = parts
          .map(([i, a, b]: number[]) => paragraphs[i]?.textContent?.slice(a, b))
          .join(" · ");
        const unchanged = current === quote;
        if (!unchanged)
          row.append(
            text("（正文已变更，请重新定位）", "（正文已變更，請重新定位）"),
          );
        const edit = document.createElement("textarea");
        edit.ariaLabel = text("批注", "批註");
        edit.value = notes.join("\n");
        edit.onchange = () => set(key, [meta, quote, edit.value].join("\n"));
        const remove = document.createElement("button");
        remove.textContent = text("移除", "移除");
        remove.onclick = async () => {
          await del(key);
          await paint();
        };
        const go = document.createElement("button");
        go.textContent = text("回到原文　", "回到原文　");
        go.onclick = () =>
          paragraphs[parts[0][0]]?.scrollIntoView({ block: "center" });
        row.append(edit, go, remove);
        marks.append(row);
        if (!unchanged) continue;
        for (const [index, from, to] of parts) {
          const node = paragraphs[index]?.firstChild;
          if (!node || node.nodeType !== 3) continue;
          const r = new Range();
          r.setStart(node, from);
          r.setEnd(node, to);
          colors[color].push(r);
        }
      } catch {
        continue;
      }
    }
    if ("highlights" in CSS && "Highlight" in window)
      colors.forEach((ranges, i) =>
        CSS.highlights.set("ink" + i, new Highlight(...ranges)),
      );
  }
  bar.querySelectorAll<HTMLButtonElement>("[data-color]").forEach(
    (btn) =>
      (btn.onclick = async () => {
        if (!selection) return;
        const range = selection,
          parts = paragraphs
            .flatMap((p, i) =>
              range.intersectsNode(p) && p.offsetWidth
                ? [[i, offset(p, range, true), offset(p, range, false)]]
                : [],
            )
            .filter(([, a, b]) => b > a);
        if (!parts.length) return;
        const quote = parts
          .map(([i, a, b]) => paragraphs[i].textContent!.slice(a, b))
          .join(" · ");
        await set(
          prefix + Date.now(),
          [
            JSON.stringify({ parts, color: +btn.dataset.color!, day }),
            quote,
            input.value,
          ].join("\n"),
        );
        close();
        await paint();
        panel.open = true;
      }),
  );
  await paint();
}
