import { interpret, motion } from "./divine";
import { change, numbers, coins, stalks } from "./cast";
import type * as db from "idb-keyval";
type Book = {
  id: number;
  name: string;
  b: string;
  url: string;
  tr: string;
  lines: string[];
  image: string;
  j: string;
  translation: string;
  tag?: string;
  idea: string;
  action: string;
  tips?: string[];
};
type Context = Pick<
  typeof db,
  "get" | "set" | "del" | "entries" | "clear" | "setMany"
> & {
  base: string;
  root: string;
  hant: boolean;
  day: number;
  $: <T extends HTMLElement = HTMLElement>(id: string) => T;
  all: (q: string) => HTMLElement[];
  click: (id: string, f: () => unknown) => void;
  choose: (id: string, f: (v: string) => void) => void;
  speak: (text: string) => void;
  t: (a: string, b: string) => string;
};
const lineNames = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];
export async function start(ctx: Context) {
  const { $, base, day, get, set, click, choose, all, t } = ctx;
  const app = $("interactive"),
    tool = app.dataset.tool;
  const book: Book[] = await fetch(base + "book.json").then((r) => r.json());
  const find = (b: string) => book.find((x) => x.b === b)!;
  const link = (g: Book) =>
    '<a class="link" href="' + base + g.url + '">' + g.name + " ↗</a>";
  const btn = (id: string, title: string) =>
    '<button type="button" class="btn" id="' + id + '">' + title + "</button>";
  const opt = (a: string[], selected = 0) =>
    a
      .map(
        (x, i) =>
          '<option value="' +
          i +
          '"' +
          (i === selected ? " selected" : "") +
          ">" +
          x +
          "</option>",
      )
      .join("");
  const value = (id: string) => $<HTMLInputElement>(id).value;
  function html(id: string, s: string) {
    $(id).innerHTML = s;
  }
  const render = (s: string) => html("interactive", s);
  if (tool === "atlas") {
    let b = new URLSearchParams(location.search).get("b") || "";
    if (!/^[01]{6}$/.test(b)) b = "111111";
    let pos: "lower" | "upper" = "lower";
    render(
      "<p>" +
        t(
          "从下往上点击爻线，实线为阳，断线为阴。",
          "從下往上點擊爻線，實線為陽，斷線為陰。",
        ) +
        '</p><div class="panel" style="text-align:center"><div class="hex">' +
        lineNames
          .map(
            (name) =>
              '<button type="button" aria-label="' + name + '"></button>',
          )
          .join("") +
        '</div><h2 id="result"></h2><p id="rel"></p></div>',
    );
    function show() {
      const x = find(b);
      all(".hex button").forEach((el, i) => {
        el.classList.toggle("yin", b[i] === "0");
        el.setAttribute("aria-pressed", String(b[i] === "1"));
      });
      html("result", link(x) + " · " + x.tr[1] + "上" + x.tr[0] + "下");
      html(
        "rel",
        [t("互卦", "互卦"), t("错卦", "錯卦"), t("综卦", "綜卦")]
          .map(
            (k, i) =>
              k +
              " " +
              link(
                find(
                  [
                    b.slice(1, 4) + b.slice(2, 5),
                    b.replace(/[01]/g, (c) => (c === "0" ? "1" : "0")),
                    [...b].reverse().join(""),
                  ][i],
                ),
              ),
          )
          .join("　"),
      );
    }
    all(".hex button").forEach(
      (el, i) =>
        (el.onclick = () => {
          b = b.slice(0, i) + (b[i] === "0" ? 1 : 0) + b.slice(i + 1);
          show();
        }),
    );
    all("[data-pos]").forEach(
      (el) =>
        (el.onclick = () => {
          pos = el.dataset.pos === "upper" ? "upper" : "lower";
          all("[data-pos]").forEach((x) =>
            x.setAttribute("aria-pressed", String(x === el)),
          );
        }),
    );
    all("[data-tr]").forEach(
      (el) =>
        (el.onclick = () => {
          b =
            pos === "upper"
              ? b.slice(0, 3) + el.dataset.tr
              : el.dataset.tr + b.slice(3);
          show();
        }),
    );
    show();
  }
  if (tool === "daily") {
    const g = book[day % 64],
      k = "daily:" + day;
    render(
      '<div class="panel"><h2>' +
        link(g) +
        '</h2><p class="classic">' +
        g.j +
        "</p><h3>" +
        t("今日一爻", "今日一爻") +
        "</h3><p>" +
        g.lines[Math.floor(day / 64) % 6] +
        "</p><h3>" +
        t("今日一读", "今日一讀") +
        "</h3><p>" +
        g.image +
        '</p><a class="link" href="' +
        base +
        'practice/">' +
        t("今日一练 →", "今日一練 →") +
        "</a><h3>" +
        t("今日一悟", "今日一悟") +
        '</h3><textarea aria-label="' +
        t("今日一悟", "今日一悟") +
        '" id="thought"></textarea>' +
        btn("keep", t("保存感悟", "儲存感悟")) +
        "</div>",
    );
    await (await import("./learn")).recommend(ctx, book);
    $("keep").insertAdjacentHTML(
      "afterend",
      btn("shareDay", t("分享今日一卦", "分享今日一卦")),
    );
    click("shareDay", async () =>
      (await import("./extras")).shareCard(
        g.name,
        g.image,
        ctx.root + "images/" + String(g.id).padStart(2, "0") + ".webp",
      ),
    );
    $<HTMLTextAreaElement>("thought").value = (await get(k)) || "";
    click("keep", async () => {
      await ctx.setMany([
        [k, value("thought")],
        ["streak:" + day, day],
      ]);
      $("keep").textContent = "✓";
    });
  }
  if (tool === "practice") return (await import("./learn")).practice(ctx, book);
  if (tool === "recite") return (await import("./recite")).recite(ctx, book);
  if (tool === "divine") {
    const cats = [
      t("随心起卦", "隨心起卦"),
      t("事业", "事業"),
      t("感情", "感情"),
      t("财运", "財運"),
      t("学业", "學業"),
      t("家庭", "家庭"),
      t("健康", "健康"),
      t("出行", "出行"),
      t("其他", "其他"),
    ];
    const focuses = [
      t("眼前有什么条件在变化？", "眼前有什麼條件在變化？"),
      t("哪些准备已经完成？", "哪些準備已經完成？"),
      t("双方表达过各自的需要吗？", "雙方表達過各自的需要嗎？"),
      t("哪些代价仍需核实？", "哪些代價仍需核實？"),
      t("最小的学习目标是什么？", "最小的學習目標是什麼？"),
      t("谁的需要容易被忽略？", "誰的需要容易被忽略？"),
      t("有哪些情况需要向医生说明？", "有哪些情況需要向醫生說明？"),
      t("行程有哪些备选安排？", "行程有哪些備選安排？"),
      t("下一步可以先验证什么？", "下一步可以先驗證什麼？"),
    ];
    render(
      "<p>" +
        t(
          "仅供传统文化学习与个人反思。系统按类别组合材料，不分析问题文字。仅主动保存时写入本机，健康、理财问题请咨询专业人士。",
          "僅供傳統文化學習與個人反思。系統按類別組合材料，不分析問題文字。僅主動儲存時寫入本機，健康、理財問題請諮詢專業人士。",
        ) +
        '</p><div class="panel"><div class="row"><select id="category" aria-label="' +
        t("问题类别", "問題類別") +
        '">' +
        opt(cats) +
        '</select><select aria-label="' +
        t("起卦方法", "起卦方法") +
        '" id="method">' +
        opt([
          t("三枚钱法", "三枚錢法"),
          t("大衍蓍草", "大衍蓍草"),
          t("时间起卦", "時間起卦"),
          t("数字起卦", "數字起卦"),
          t("手动排卦", "手動排卦"),
        ]) +
        '</select></div><textarea id="question" placeholder="' +
        t("所问之事（选填）", "所問之事（選填）") +
        '"></textarea><div id="fields"></div><output id="log"></output><div id="result"></div></div>',
    );
    let lifecycle = new AbortController();
    function setup() {
      lifecycle.abort();
      lifecycle = new AbortController();
      const m = +value("method");
      let v: number[] = [],
        log: string[] = [];
      $("log").textContent = "";
      $("result").textContent = "";
      html(
        "fields",
        [
          "<p>" +
            t(
              "正面记 3，背面记 2。自初爻开始。",
              "正面記 3，背面記 2。自初爻開始。",
            ) +
            '</p><div class="row">' +
            btn("once", t("投三枚钱", "投三枚錢")) +
            btn("auto", t("一键六爻", "一鍵六爻")) +
            '<select id="real" aria-label="' +
            t("手工铜钱结果", "手工銅錢結果") +
            '">' +
            opt([
              t("三背", "三背"),
              t("一正", "一正"),
              t("二正", "二正"),
              t("三正", "三正"),
            ]) +
            "</select>" +
            btn("record", t("录入", "錄入")) +
            "</div>",
          "<p>" +
            t(
              "四十九策分为两堆，右堆挂一。两边分别以四为组，余零记四，移去挂一与两边余策。三变后将余下总数除以四，得到一爻。",
              "四十九策分為兩堆，右堆掛一。兩邊分別以四為組，餘零記四，移去掛一與兩邊餘策。三變後將餘下總數除以四，得到一爻。",
            ) +
            "</p>" +
            btn("once", t("推演第一变", "推演第一變")) +
            " " +
            btn("auto", t("自动推演", "自動推演")),
          '<input type="datetime-local" id="time" aria-label="' +
            t("起卦时间", "起卦時間") +
            '"/> ' +
            btn("run", t("按本地时间起卦", "按本地時間起卦")),
          "<p>" +
            t(
              "分别输入上、下卦的正整数，两数相加取动爻。",
              "分別輸入上、下卦的正整數，兩數相加取動爻。",
            ) +
            '</p><div class="row"><input type="number" id="a" value="1" min="1" aria-label="' +
            t("上卦数字", "上卦數字") +
            '"/><input type="number" id="b" value="2" min="1" aria-label="' +
            t("下卦数字", "下卦數字") +
            '"/>' +
            btn("run", t("计算", "計算")) +
            "</div>",
          '<div class="manualLines">' +
            lineNames
              .map(
                (name, i) =>
                  "<label>" +
                  name +
                  ' <select id="l' +
                  i +
                  '">' +
                  opt(
                    [
                      t("6 老阴（动）", "6 老陰（動）"),
                      t("7 少阳（静）", "7 少陽（靜）"),
                      t("8 少阴（静）", "8 少陰（靜）"),
                      t("9 老阳（动）", "9 老陽（動）"),
                    ],
                    1,
                  ) +
                  "</select></label>",
              )
              .join("") +
            "</div>" +
            btn("run", t("排卦", "排卦")),
        ][m] +
          " " +
          btn("reset", t("重来", "重來")),
      );
      if (m === 2)
        $<HTMLInputElement>("time").value = new Date(
          Date.now() - new Date().getTimezoneOffset() * 60000,
        )
          .toISOString()
          .slice(0, 16);
      const now = () =>
        m === 2
          ? value("time")
          : new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
              .toISOString()
              .slice(0, 16);
      const methodName =
        $<HTMLSelectElement>("method").selectedOptions[0].textContent;
      if (m === 0) motion(ctx, () => step(), lifecycle.signal);
      $("rolling")?.remove();
      const visual = document.createElement("div");
      visual.id = "rolling";
      $("log").before(visual);
      function finish() {
        visual.replaceChildren();
        lifecycle.abort();
        const { b, z, move, rule } = change(v),
          g = find(b),
          target = find(z);
        const key = +value("category"),
          focus = focuses[key];
        const summary =
          g.name +
          " → " +
          target.name +
          "　" +
          (move.length
            ? t("动爻 ", "動爻 ") + move.map((i) => lineNames[i]).join("、")
            : t("静卦", "靜卦"));
        const ruleLabel = [
          t("静卦 · 读本卦卦辞", "靜卦 · 讀本卦卦辭"),
          t("一爻动 · 读本卦动爻", "一爻動 · 讀本卦動爻"),
          t(
            "二爻动 · 读本卦两动爻（以上爻为主）",
            "二爻動 · 讀本卦兩動爻（以上爻為主）",
          ),
          t("三爻动 · 并读本卦与之卦卦辞", "三爻動 · 並讀本卦與之卦卦辭"),
          t(
            "四爻动 · 读之卦两静爻（以下爻为主）",
            "四爻動 · 讀之卦兩靜爻（以下爻為主）",
          ),
          t("五爻动 · 读之卦静爻", "五爻動 · 讀之卦靜爻"),
          rule[0] === 6
            ? t("六爻皆动 · 乾坤读用辞", "六爻皆動 · 乾坤讀用辭")
            : t("六爻皆动 · 读之卦卦辞", "六爻皆動 · 讀之卦卦辭"),
        ][move.length];
        const refGua = move.length >= 4 && move.length <= 5 ? target : g;
        const text = rule
          .map((i) => (i === -1 ? g.j : i === -2 ? target.j : refGua.lines[i]))
          .join("　");
        const ruleTips = rule
          .filter((i) => i >= 0)
          .map((i) => refGua.tips?.[i])
          .filter(Boolean) as string[];
        const applied =
          g.idea +
          " " +
          [
            t("观察当下", "觀察當下"),
            t("项目分工", "專案分工"),
            t("相互倾听", "相互傾聽"),
            t("核对预算", "核對預算"),
            t("检查学习过程", "檢查學習過程"),
            t("家庭协商", "家庭協商"),
            t("记录近况", "記錄近況"),
            t("规划行程", "規劃行程"),
            t("整理信息", "整理資訊"),
          ][key] +
          " · " +
          focus;
        const bodies = [
          "<p>" +
            (g.tag || g.image) +
            "</p><p>" +
            cats[key] +
            " · " +
            applied +
            "</p><p>" +
            g.action +
            "</p><p>" +
            target.name +
            " · " +
            target.idea +
            "</p><a class='link' href='" +
            base +
            g.url +
            "#stories'>" +
            t("从古今故事继续学习", "從古今故事繼續學習") +
            "</a>",
          "<p><strong>" +
            ruleLabel +
            "</strong><br>" +
            text +
            "</p><p>" +
            rule
              .map((i) =>
                i === -1 ? g.translation : i === -2 ? target.translation : "",
              )
              .filter(Boolean)
              .join("　") +
            "</p>" +
            (ruleTips.length
              ? "<p>" +
                t("白话提示 · ", "白話提示 · ") +
                ruleTips.join("<br>") +
                "</p>"
              : "") +
            "<p>" +
            t("之卦大象 · ", "之卦大象 · ") +
            target.image +
            "</p>",
          "<p>" +
            t("自下向上 ", "自下向上 ") +
            v.join("、") +
            t(
              "。六与九变，七与八不变。二动以上爻为主，四动取之卦静爻以下为主。三动并读两卦。",
              "。六與九變，七與八不變。二動以上爻為主，四動取之卦靜爻以下為主。三動並讀兩卦。",
            ) +
            "</p>" +
            log.join("<br>") +
            "<p><a class='link' href='" +
            base +
            "learn/" +
            (m === 2 || m === 3 ? "11" : "07") +
            "/'>" +
            t("回到课程", "回到課程") +
            " ↗</a></p>",
        ];
        html(
          "result",
          "<h2>" +
            link(g) +
            " → " +
            link(target) +
            "</h2><p>" +
            summary +
            '</p><div class="tabs row">' +
            [
              t("简明解读", "簡明解讀"),
              t("深入分析", "深入分析"),
              t("学习原理", "學習原理"),
            ]
              .map((x, i) => btn("tab" + i, x))
              .join("") +
            '</div><section id="body"></section>' +
            btn("journal", t("保存到易学日记", "儲存到易學日記")),
        );
        void interpret(ctx, book, g, target, move, m, now(), $("result"));
        bodies.forEach((s, i) =>
          click("tab" + i, () => {
            html("body", s);
            [0, 1, 2].forEach((j) =>
              $("tab" + j)?.setAttribute("aria-pressed", String(j === i)),
            );
          }),
        );
        $("tab0").click();
        const privateText = value("question");
        click("journal", async () => {
          await set(
            "journal:" + Date.now(),
            [
              privateText,
              cats[key],
              summary,
              methodName,
              now(),
              text,
              v.join(" "),
              log.join("；"),
              g.idea,
              focus,
              t("个人理解", "個人理解"),
              "",
              t("后续发展", "後續發展"),
              "",
              t("复盘感悟", "復盤感悟"),
              "",
            ].join("\n"),
          );
          $("journal").textContent = "✓";
        });
      }
      let pending: ReturnType<typeof stalks> | undefined,
        round = 0;
      function step(manual = false, auto = false) {
        if (v.length === 6) return;
        if (m === 1) {
          const r = (pending ??= stalks());
          if (!auto && ++round < 3) {
            visual.innerHTML =
              '<div class="stalks">' +
              r.log
                .slice(0, round)
                .map(
                  ([a, b, x, y, n], i) =>
                    "<p>" +
                    t("第" + (i + 1) + "变", "第" + (i + 1) + "變") +
                    " · " +
                    a +
                    " + " +
                    b +
                    " − 1 − " +
                    x +
                    " − " +
                    y +
                    " = " +
                    n +
                    "</p>",
                )
                .join("") +
              "</div>";
            $("once").textContent =
              t("继续推演", "繼續推演") + " " + (round + 1) + "/3";
            return;
          }
          round = 0;
          pending = undefined;
          $("once").textContent = t("推演下一爻", "推演下一爻");
          v.push(r.value);
          log.push(
            r.log
              .map(
                ([a, b, x, y, n], i) =>
                  t("变", "變") +
                  (i + 1) +
                  " · " +
                  a +
                  " + " +
                  b +
                  " → " +
                  t("挂一", "掛一") +
                  " · " +
                  t("余", "餘") +
                  x +
                  " / " +
                  y +
                  " → " +
                  n,
              )
              .join("，"),
          );
        } else {
          const c = manual
            ? Array.from({ length: 3 }, (_, j) => (j < +value("real") ? 3 : 2))
            : coins();
          v.push(manual ? 6 + +value("real") : c.reduce((a, b) => a + b, 0));
          log.push((manual ? t("手录 ", "手錄 ") : "") + c.join("+"));
        }
        visual.innerHTML =
          m === 0
            ? '<div class="toss">' +
              (manual
                ? [...Array(3)].map((_, j) => (j < +value("real") ? 3 : 2))
                : log.at(-1)!.split("+")
              )
                .map((x) => "<span>" + x + "</span>")
                .join("") +
              "</div>"
            : '<div class="stalks">' +
              log
                .at(-1)!
                .split("，")
                .map((s) => "<p>" + s + "</p>")
                .join("") +
              "</div>";
        $("log").textContent = v.join(" · ");
        if (v.length === 6) finish();
      }
      click("once", () => step());
      click("record", () => step(true));
      click("auto", () => {
        while (v.length < 6) step(false, true);
      });
      click("reset", setup);
      click("run", async () => {
        try {
          if (m === 2) {
            const { Solar } = await import("lunar-javascript");
            const date = new Date(value("time"));
            if (!Number.isFinite(+date)) throw Error();
            const d = Solar.fromDate(date).getLunar(),
              a = d.getYearZhiIndex() + 1 + Math.abs(d.getMonth()) + d.getDay(),
              b = a + d.getTimeZhiIndex() + 1;
            v = numbers(a, b, b);
            if (!document.contains(visual)) return;
            log = [
              value("time") +
                " · " +
                t("农历年支、月、日", "農曆年支、月、日") +
                " " +
                (d.getYearZhiIndex() + 1) +
                " + " +
                Math.abs(d.getMonth()) +
                " + " +
                d.getDay() +
                " = " +
                a +
                t(" · 加时支 ", " · 加時支 ") +
                (d.getTimeZhiIndex() + 1) +
                " = " +
                b,
              t("上卦数", "上卦數") +
                " " +
                (((a - 1) % 8) + 1) +
                " · " +
                t("下卦数", "下卦數") +
                " " +
                (((b - 1) % 8) + 1) +
                " · " +
                t("动爻", "動爻") +
                " " +
                (((b - 1) % 6) + 1),
            ];
          } else if (m === 3) v = numbers(+value("a"), +value("b"));
          else {
            v = Array.from({ length: 6 }, (_, i) => 6 + +value("l" + i));
            log = v.map((n, i) => lineNames[i] + " · " + n);
          }
          if (m === 3)
            log = [
              t("上数", "上數") +
                " " +
                Number(value("a")) +
                " · " +
                t("下数", "下數") +
                " " +
                Number(value("b")) +
                " · " +
                t("各除八定卦，和除六定爻", "各除八定卦，和除六定爻"),
            ];
          finish();
        } catch {
          $("log").textContent = t(
            "请核对输入的日期或正整数",
            "請核對輸入的日期或正整數",
          );
        }
      });
    }
    choose("method", setup);
    setup();
  }
  if (tool === "me")
    await (await import("./study")).study(ctx, book, render, btn);
}
export type { Context, Book };
