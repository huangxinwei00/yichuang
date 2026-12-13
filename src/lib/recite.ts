import type { Context, Book } from "./tools";
export async function recite(ctx: Context, book: Book[]) {
  const { $, t, click, day, entries, setMany, speak } = ctx;
  const history = new Map(await entries());
  const verseNames = [
    t("卦辞", "卦辭"),
    t("大象", "大象"),
    t("初爻", "初爻"),
    t("二爻", "二爻"),
    t("三爻", "三爻"),
    t("四爻", "四爻"),
    t("五爻", "五爻"),
    t("上爻", "上爻"),
  ];
  const keyOf = (prefix: string, id: number, v: number) =>
    prefix + ":" + id + (v ? ":" + v : "");
  const verseDue = (id: number, v: number) =>
    history.has(keyOf("review", id, v))
      ? Number(history.get(keyOf("review", id, v)))
      : undefined;
  const due = (g: Book) => {
    const scheduled = Array.from({ length: 8 }, (_, v) =>
      verseDue(g.id, v),
    ).filter((x): x is number => x !== undefined);
    return scheduled.length ? Math.min(...scheduled) : day;
  };
  const hasAny = (id: number) =>
    Array.from({ length: 8 }, (_, v) =>
      history.has(keyOf("review", id, v)),
    ).some(Boolean);
  const queue = [...book].sort(
    (a, b) => due(a) - due(b) || Number(hasAny(b.id)) - Number(hasAny(a.id)),
  );
  const app = $("interactive");
  app.innerHTML = `<div class="row"><label>${t("每日目标", "每日目標")} <select id="plan"><option>3</option><option>5</option><option>10</option></select></label><select id="which" aria-label="卦">${queue.map((g) => `<option value="${g.id}">${g.name}${due(g) > day ? " · +" + (due(g) - day) : ""}</option>`).join("")}</select><select id="verse" aria-label="篇目">${verseNames.map((x) => `<option>${x}</option>`).join("")}</select></div><section class="panel"><output id="pace"></output><p class="classic" id="prompt"></p><div class="row"><button class="btn" id="hint">${t("逐句提示", "逐句提示")}</button><button class="btn" id="audio">${t("朗读", "朗讀")}</button><button class="btn" id="answer">${t("看原文", "看原文")}</button></div><textarea aria-label="默写" id="draft" placeholder="${t("试着默写原文，校对时忽略标点", "試著默寫原文，校對時忽略標點")}"></textarea><div class="row"><button class="btn" id="compare">${t("校对", "校對")}</button><button class="btn" id="repeat">${t("明天复习", "明天複習")}</button><button class="btn primary" id="known">${t("已掌握", "已掌握")}</button></div><output id="notice" aria-live="polite"></output></section>`;
  const plan = $<HTMLSelectElement>("plan"),
    which = $<HTMLSelectElement>("which"),
    verse = $<HTMLSelectElement>("verse"),
    draft = $<HTMLTextAreaElement>("draft");
  if (["3", "5", "10"].includes(localStorage.recitePlan))
    plan.value = localStorage.recitePlan;
  let g: Book,
    text = "",
    sentences: string[] = [],
    hint = 0;
  const done = new Set<string>();
  for (const x of queue)
    for (let v = 0; v < 8; v++) {
      const r = Number(history.get(keyOf("review", x.id, v))),
        iv = Number(history.get(keyOf("interval", x.id, v)));
      if (r && iv && r - iv === day) done.add(x.id + ":" + v);
    }
  function syncVerseOptions(id: number) {
    Array.from(verse.options).forEach((opt, idx) => {
      const d = verseDue(id, idx);
      opt.textContent =
        verseNames[idx] + (d !== undefined && d > day ? " · +" + (d - day) : "");
    });
  }
  function pace() {
    $("pace").textContent =
      t("今日已练 ", "今日已練 ") +
      done.size +
      " / " +
      plan.value +
      (done.size >= +plan.value ? " ✓" : "");
  }
  function show() {
    g = book[+which.value - 1];
    syncVerseOptions(g.id);
    text = [g.j, g.image, ...g.lines][verse.selectedIndex];
    sentences = text.split(/(?<=[，。！？；：])/u).filter(Boolean);
    hint = 0;
    draft.value = "";
    $("notice").textContent = "";
    $("prompt").textContent = text.replace(
      /(\p{Script=Han})\p{Script=Han}/gu,
      "$1□",
    );
    pace();
  }
  which.onchange = () => {
    const id = +which.value;
    const dueIdx = Array.from({ length: 8 }, (_, idx) => idx).find((idx) => {
      const d = verseDue(id, idx);
      return d !== undefined && d <= day;
    });
    if (dueIdx !== undefined) verse.selectedIndex = dueIdx;
    show();
  };
  verse.onchange = show;
  plan.onchange = () => {
    localStorage.recitePlan = plan.value;
    pace();
  };
  const firstDue = Array.from({ length: 8 }, (_, idx) => idx).find((idx) => {
    const d = verseDue(+which.value, idx);
    return d !== undefined && d <= day;
  });
  if (firstDue !== undefined) verse.selectedIndex = firstDue;
  show();
  click("audio", () => speak(text));
  click("answer", () => ($("prompt").textContent = text));
  click(
    "hint",
    () => ($("prompt").textContent = sentences.slice(0, ++hint).join("")),
  );
  const norm = (s: string) => s.replace(/[\p{P}\s]/gu, "");
  click("compare", () => {
    const a = Array.from(norm(draft.value)),
      b = Array.from(norm(text));
    const i = b.findIndex((x, j) => x !== a[j]);
    $("notice").textContent =
      i < 0 && a.length === b.length
        ? "✓ " + t("全部正确", "全部正確")
        : t("首处差异", "首處差異") +
          " · " +
          ((i < 0 ? b.length : i) + 1) +
          "　" +
          text;
  });
  async function save(known: boolean) {
    const id = g.id,
      v = verse.selectedIndex,
      rKey = keyOf("review", id, v),
      iKey = keyOf("interval", id, v),
      interval = known
        ? Math.min(60, (Number(history.get(iKey)) || 1) * 2)
        : 1;
    await setMany([
      [rKey, day + interval],
      [iKey, interval],
      ["streak:" + day, day],
    ]);
    done.add(id + ":" + v);
    history.set(rKey, day + interval);
    history.set(iKey, interval);
    const nextDue = due(g);
    which.selectedOptions[0].textContent =
      g.name + (nextDue > day ? " · +" + (nextDue - day) : "");
    const otherDueVerse = Array.from({ length: 8 }, (_, idx) => idx).find(
      (idx) => {
        const d = verseDue(id, idx);
        return idx !== v && d !== undefined && d <= day;
      },
    );
    if (otherDueVerse !== undefined) {
      verse.selectedIndex = otherDueVerse;
    } else {
      which.selectedIndex = (which.selectedIndex + 1) % queue.length;
      const nextId = +which.value;
      const nextVerseDue = Array.from({ length: 8 }, (_, idx) => idx).find(
        (idx) => {
          const d = verseDue(nextId, idx);
          return d !== undefined && d <= day;
        },
      );
      if (nextVerseDue !== undefined) verse.selectedIndex = nextVerseDue;
    }
    show();
    $("notice").textContent =
      book[id - 1].name +
      "（" +
      verseNames[v] +
      "） · " +
      interval +
      t(" 天后复习", " 天後複習");
  }
  click("repeat", () => save(false));
  click("known", () => save(true));
}
