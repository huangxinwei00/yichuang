import { diagram } from "./na";
import { tri } from "./cast";
import type { Context, Book } from "./tools";
function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export async function practice(ctx: Context, book: Book[]) {
  const { $, all, t, base, day, click, set, del } = ctx,
    app = $("interactive");
  const lib = (await fetch(base + "practice/deck.json").then((r) =>
    r.json(),
  )) as { questions: string[][]; names: string[] };
  const query = new URLSearchParams(location.search);
  const saved = await ctx.entries();
  document.querySelector('[data-card-entry="review"]')?.append(" · "+saved.filter(([key])=>String(key).startsWith('cardwrong:')).length);
  const mistakes = new Set(
    saved
      .map(([k]) => String(k))
      .filter((k) => {
        const parts = k.split(":");
        return (
          /^vocab:1:[0-7]$/.test(k) ||
          (/^vocab:10:\d+:\d+$/.test(k) &&
            !!lib.questions[+parts[2]]?.[+parts[3]])
        );
      }),
  );
  const wrong = saved
    .filter(([k]) => String(k).startsWith("wrong:"))
    .map(([k]) => book[Number(String(k).split(":")[1]) - 1])
    .filter(Boolean);
  const tabs = [
    t("综合测试", "綜合測試"),
    t("八卦识图", "八卦識圖"),
    t("六画辨卦", "六畫辨卦"),
    t("上下卦组合", "上下卦組合"),
    t("变爻练习", "變爻練習"),
    t("爻辞匹配", "爻辭匹配"),
    t("判断题", "判斷題"),
    t("填空题", "填空題"),
    t("生活情境", "生活情境"),
    t("错题本", "錯題本"),
    t("章节测试", "章節測試"),
  ];
  app.innerHTML =
    '<div class="row tabs">' +
    tabs
      .map((x, i) => '<button data-test="' + i + '">' + x + "</button>")
      .join("") +
    '</div><select aria-label="课程" id="chapterPick">' +
    lib.names
      .map((x, i) => '<option value="' + i + '">' + x + "</option>")
      .join("") +
    '</select><section id="exam" class="panel"></section>';
  const card = $("exam"),
    pick = $<HTMLSelectElement>("chapterPick");
  pick.value = String(
    Math.max(
      0,
      Math.min(11, Math.floor(Number(query.get("lesson") || 1)) - 1),
    ) || 0,
  );
  const sign = t("乾兑离震巽坎艮坤", "乾兌離震巽坎艮坤");
  const options = (answer: string, pool: string[]) =>
    shuffle([
      answer,
      ...shuffle([...new Set(pool)].filter((x) => x !== answer)).slice(0, 2),
    ]);
  let mode = 0,
    order: Book[] = [],
    triOrder = [0, 1, 2, 3, 4, 5, 6, 7],
    index = 0,
    score = 0,
    total = 8;
  let retry: string[] = [];
  function start(n: number) {
    retry = [...mistakes];
    mode = n;
    index = score = 0;
    order = shuffle(n === 9 ? [...wrong] : [...book]);
    triOrder = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
    total =
      n === 9
        ? order.length + retry.length
        : n === 10
          ? lib.questions[+pick.value].length
          : 8;
    all("[data-test]").forEach((x) =>
      x.setAttribute("aria-pressed", String(Number(x.dataset.test) === mode)),
    );
    pick.hidden = mode !== 10;
    if (!total) {
      card.textContent = t("暂无错题。", "暫無錯題。");
      return;
    }
    ask();
  }
  function ask() {
    const extra = retry[index - order.length]?.split(":");
    const g = order[index] || book[0],
      kind =
        mode === 0 ? index + 1 : mode === 9 ? (extra ? +extra[1] : 2) : mode;
    const lesson = extra && kind === 10 ? +extra[2] : +pick.value;
    const task = extra ? Number(extra.at(-1)) : index;
    const triIndex = extra ? +extra[2] : triOrder[index % 8];
    let title = "",
      answer = g.name,
      pool = book.map((x) => x.name),
      feedback = g.image,
      url = g.url;
    const j = index % 6;
    switch (kind) {
      case 1:
        title = diagram(tri[triIndex]);
        answer = sign[triIndex];
        pool = [...sign];
        feedback =
          answer + " · " + t("天泽火雷风水山地", "天澤火雷風水山地")[triIndex];
        url = "atlas/";
        break;
      case 2:
        title = diagram(g.b);
        break;
      case 3:
        title = g.tr[1] + "上 " + g.tr[0] + "下";
        break;
      case 4: {
        const changed = book.find(
          (x) =>
            x.b ===
            g.b.slice(0, j) + (g.b[j] === "0" ? "1" : "0") + g.b.slice(j + 1),
        )!;
        title =
          diagram(g.b) +
          "<br>" +
          g.name +
          " · " +
          t("自下第", "自下第") +
          (j + 1) +
          t("爻变", "爻變");
        answer = changed.name;
        feedback = changed.image;
        url = changed.url;
        break;
      }
      case 5:
        title = g.lines[j];
        break;
      case 6: {
        const right = Math.random() > 0.5;
        title = g.name + " · " + (right ? g.image : book[g.id % 64].image);
        pool = [t("正确", "正確"), t("错误", "錯誤")];
        answer = pool[right ? 0 : 1];
        break;
      }
      case 7: {
        const pure = g.tr[0] === g.tr[1];
        const short = pure ? g.name.slice(0, 1) : g.name.slice(2);
        answer = short;
        const maskedName = pure
          ? "___" + g.name.slice(1)
          : g.name.slice(0, 2) + "___";
        title = maskedName + "　" + g.image.replaceAll(short, "___");
        break;
      }
      case 8:
        title = g.action;
        feedback = g.idea;
        break;
      case 10: {
        const [q, a, ...rest] = lib.questions[lesson][task].split("|");
        title = q;
        answer = a;
        pool = [a, ...rest];
        url = "learn/" + String(lesson + 1).padStart(2, "0") + "/";
        feedback = lib.names[lesson];
        break;
      }
    }
    card.innerHTML =
      "<small>" +
      (index + 1) +
      " / " +
      total +
      " · " +
      tabs[kind] +
      "</small><h3>" +
      title +
      "</h3><p>" +
      (kind === 8
        ? t("哪一卦的现代应用与此相符？", "哪一卦的現代應用與此相符？")
        : kind === 1 || kind === 10
          ? ""
          : kind === 6
            ? t("卦名与大象是否相符？", "卦名與大象是否相符？")
            : kind === 7
              ? t("填入空缺的卦名", "填入空缺的卦名")
              : t("选择对应的卦", "選擇對應的卦")) +
      '</p><div class="row">' +
      (kind === 7
        ? '<input id="gap" aria-label="填空"><button class="btn" id="submit">提交</button>'
        : options(answer, pool)
            .map((o) => '<button class="btn option">' + o + "</button>")
            .join("")) +
      '</div><output id="feedback"></output><button hidden id="next" class="btn primary">' +
      t("继续", "繼續") +
      "</button>";
    function submit(a: string) {
      if (!$("next").hidden || !a) return;
      const ok = a === answer || (kind === 7 && a === g.name);
      if (ok) score++;
      void set("streak:" + day, day);
      const id = book.find((x) => x.name === answer)?.id || g.id;
      if (kind !== 1 && kind !== 10) {
        const at = wrong.findIndex((x) => x.id === id);
        if (ok && mode === 9) {
          void del("wrong:" + id);
          if (at >= 0) wrong.splice(at, 1);
        }
        if (!ok) {
          void set("wrong:" + id, day);
          if (at < 0) wrong.push(book[id - 1]);
        }
      } else {
        const k =
          kind === 1
            ? "vocab:1:" + triIndex
            : "vocab:10:" + lesson + ":" + task;
        if (ok) {
          mistakes.delete(k);
          void del(k);
        } else {
          mistakes.add(k);
          void set(k, answer);
        }
      }
      $("feedback").innerHTML =
        (ok ? "✓ " : "✗ ") +
        answer +
        '　<a class="link" href="' +
        base +
        url +
        '">' +
        feedback +
        " ↗</a>";
      $("next").hidden = false;
    }
    all(".option").forEach((n) => (n.onclick = () => submit(n.textContent!)));
    click("submit", () => submit($<HTMLInputElement>("gap").value.trim()));
    click("next", async () => {
      if (++index < total) return ask();
      await set("test:" + day, Math.round((score / total) * 8));
      const advanced = score / total > 0.7;
      card.innerHTML =
        "<h2>" +
        score +
        " / " +
        total +
        "</h2><p>" +
        t("推荐下一步", "推薦下一步") +
        '</p><a class="btn" href="' +
        base +
        (advanced ? "learn/09/" : "learn/") +
        '">' +
        (advanced ? t("进阶课程", "進階課程") : t("回到基础", "回到基礎")) +
        '</a> <button class="btn" id="again">' +
        t("再练一次", "再練一次") +
        "</button>";
      click("again", () => start(mode));
    });
  }
  all("[data-test]").forEach(
    (x) => (x.onclick = () => start(Number(x.dataset.test))),
  );
  pick.onchange = () => start(10);
  start(query.has("lesson") ? 10 : query.has("wrong") ? 9 : 0);
}
export async function recommend(ctx: Context, book: Book[]) {
  const { entries, base, t, day, $ } = ctx,
    rows = await entries(),
    read = new Set(rows.map(([k]) => String(k)));
  const wrong = rows.find(
    ([k, v]) => /^(wrong|review):/.test(String(k)) && Number(v) <= day,
  );
  const next =
    (wrong && book[+String(wrong[0]).split(":")[1] - 1]) ||
    book.find((g) => !read.has("read:" + g.id)) ||
    book[day % 64];
  const panel = document.createElement("p");
  panel.innerHTML =
    (wrong ? t("优先复习", "優先複習") : t("推荐精读", "推薦精讀")) +
    ' · <a class="link" href="' +
    base +
    next.url +
    '">' +
    next.name +
    " ↗</a>　" +
    next.idea;
  $("interactive").prepend(panel);
}
