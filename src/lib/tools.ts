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
  tag?: string;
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
export async function start(ctx: Context) {
  const { $, base, day, get, set, del, click, choose, all, speak, hant } = ctx;
  const app = $("interactive"),
    tool = app.dataset.tool;
  const book: Book[] = await fetch(base + "book.json").then((r) => r.json());
  const find = (b: string) => book.find((x) => x.b === b)!;
  const link = (g: Book) =>
    '<a class="link" href="' + base + g.url + '">' + g.name + " ↗</a>";
  const btn = (id: string, title: string) =>
    '<button class="btn" id="' + id + '">' + title + "</button>";
  const opt = (a: string[]) =>
    a.map((x, i) => '<option value="' + i + '">' + x + "</option>").join("");
  const value = (id: string) => $<HTMLInputElement>(id).value;
  const translate = hant
    ? (await import("opencc-js")).Converter({ from: "cn", to: "tw" })
    : (s: string) => s;
  function html(id: string, s: string) {
    $(id).innerHTML = translate(s);
  }
  const render = (s: string) => html("interactive", s);
  if (tool === "atlas") {
    let b = new URLSearchParams(location.search).get("b") || "";
    if (!/^[01]{6}$/.test(b)) b = "111111";
    render(
      '<p>从下往上点击爻线，实线为阳，断线为阴。</p><div class="panel" style="text-align:center"><div class="hex">' +
        [...b]
          .map((_, i) => '<button aria-label="第' + (i + 1) + '爻"></button>')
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
        ["互卦", "错卦", "综卦"]
          .map(
            (k, i) =>
              k +
              " " +
              link(
                find(
                  [
                    b.slice(1, 4) + b.slice(2, 5),
                    b.replace(/[01]/g, (x) => (x === "0" ? "1" : "0")),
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
    all("[data-tr]").forEach(
      (el) =>
        (el.onclick = () => {
          b = el.dataset.tr + b.slice(3);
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
        "</p><h3>今日一爻</h3><p>" +
        g.lines[Math.floor(day / 64) % 6] +
        "</p><h3>今日一读</h3><p>" +
        g.image +
        '</p><a class="link" href="' +
        base +
        'practice/">今日一练 →</a><h3>今日一悟</h3><textarea aria-label="今日一悟" id="thought"></textarea>' +
        btn("keep", "保存感悟") +
        "</div>",
    );
    $<HTMLTextAreaElement>("thought").value = (await get(k)) || "";
    click("keep", async () => {
      await set(k, value("thought"));
      $("keep").textContent = "✓";
    });
  }
  if (tool === "practice" || tool === "recite") {
    let n = 0,
      score = 0;
    const due = (await ctx.entries())
      .filter(
        ([k, v]) =>
          String(k).startsWith(tool === "practice" ? "wrong:" : "review:") &&
          Number(v) <= day,
      )
      .map(([k]) => +String(k).split(":")[1] - 1);
    function ask() {
      const g = book[due[n] ?? (day + n * 13) % 64];
      if (tool === "recite") {
        const text = g.image;
        render(
          '<section class="panel"><h2>' +
            link(g) +
            ' · 大象</h2><p class="classic" id="prompt">' +
            text.slice(0, 2) +
            '……</p><textarea id="copy" placeholder="默写完整大象"></textarea><div class="row">' +
            btn("hint", "提示一字") +
            btn("audio", "朗读") +
            btn("submit", "校对") +
            btn("next", "下一句") +
            '</div><output id="result"></output></section>',
        );
        let i = 2;
        click("hint", () => ($("prompt").textContent = text.slice(0, ++i)));
        click("audio", () => speak(text));
        click("submit", () => {
          const norm = (s: string) => s.replace(/[\s，。；、：「」]/g, "");
          const ok = norm(value("copy")) === norm(text);
          $("result").textContent = (ok ? "✓ " : "✗ ") + text;
          set("review:" + g.id, day + (ok ? 3 : 1));
        });
      } else {
        const opts = [g, book[g.id % 64], book[(g.id + 5) % 64]].sort(
          () => Math.random() - 0.5,
        );
        render(
          '<section class="panel"><small>第 ' +
            (n + 1) +
            " / 8 题 · 已答对 " +
            score +
            "</small><h2>" +
            (n % 2 ? g.image : "上卦为" + g.tr[1] + "，下卦为" + g.tr[0]) +
            '</h2><p>对应哪一卦？</p><div class="row">' +
            opts.map((x) => btn("opt" + x.id, x.name)).join("") +
            '</div><output id="result"></output>' +
            btn("next", "继续") +
            "</section>",
        );
        $("next").hidden = true;
        opts.forEach((x) =>
          click("opt" + x.id, () => {
            if (!$("next").hidden) return;
            const ok = g.id === x.id;
            if (ok) {
              score++;
              del("wrong:" + g.id);
            } else set("wrong:" + g.id, day);
            html("result", (ok ? "✓ " : "✗ ") + link(g) + "　" + g.image);
            $("next").hidden = false;
          }),
        );
      }
      click("next", () => {
        if (++n === 8 && tool === "practice") {
          set("test:" + day, score);
          render(
            "<h2>答对 " +
              score +
              ' / 8</h2><a class="btn" href="' +
              base +
              (score > 5 ? "yizhuan/" : "learn/") +
              '">推荐学习 · ' +
              (score > 5 ? "十翼精读" : "入门教程") +
              "</a>",
          );
        } else ask();
      });
    }
    ask();
  }
  if (tool === "divine") {
    const cats = [
      "随心起卦",
      "事业",
      "感情",
      "财运",
      "学业",
      "家庭",
      "健康",
      "出行",
      "其他",
    ];
    render(
      '<p>仅供传统文化学习与个人反思。问题只在选择保存后写入本机。</p><div class="panel"><div class="row"><select id="category" aria-label="问题类别">' +
        opt(cats) +
        '</select><select aria-label="起卦方法" id="method">' +
        opt(["三枚钱法", "大衍蓍草", "时间起卦", "数字起卦", "手动排卦"]) +
        '</select></div><textarea id="question" placeholder="所问之事（选填）"></textarea><div id="fields"></div><output id="log"></output><div id="result"></div></div>',
    );
    function setup() {
      const m = +value("method");
      let v: number[] = [],
        log: string[] = [];
      $("log").textContent = "";
      $("result").textContent = "";
      html(
        "fields",
        [
          '<p>正面记 3，背面记 2。自初爻开始。</p><div class="row">' +
            btn("once", "投三枚钱") +
            btn("auto", "一键六爻") +
            '<select id="real">' +
            opt(["三背", "一正", "二正", "三正"]) +
            "</select>" +
            btn("record", "录入") +
            "</div>",
          btn("once", "推演一爻") + " " + btn("auto", "自动推演"),
          '<input type="datetime-local" id="time"/> ' +
            btn("run", "按本地时间起卦"),
          '<p>分别输入上、下卦的正整数，两数相加取动爻。</p><div class="row"><input type="number" id="a" value="1"/><input type="number" id="b" value="2"/>' +
            btn("run", "计算") +
            "</div>",
          Array.from(
            { length: 6 },
            (_, i) =>
              "<label>第" +
              (i + 1) +
              '爻 <select id="l' +
              i +
              '">' +
              opt(["6 老阴", "7 少阳", "8 少阴", "9 老阳"]) +
              "</select></label> ",
          ).join("") + btn("run", "排卦"),
        ][m] +
          " " +
          btn("reset", "重来"),
      );
      if (m === 2)
        $<HTMLInputElement>("time").value = new Date(
          Date.now() - new Date().getTimezoneOffset() * 60000,
        )
          .toISOString()
          .slice(0, 16);
      function finish() {
        const { b, z, move, rule } = change(v),
          g = find(b),
          target = find(z);
        const key = +value("category"),
          focus = [
            "眼前有什么条件在变化？",
            "哪些准备已经完成？",
            "双方表达过各自的需要吗？",
            "哪些代价仍需核实？",
            "最小的学习目标是什么？",
            "谁的需要容易被忽略？",
            "有哪些情况需要向医生说明？",
            "行程有哪些备选安排？",
            "下一步可以先验证什么？",
          ][key];
        const summary =
          g.name +
          " → " +
          target.name +
          "　" +
          (move.length ? "动爻 " + move.map((i) => i + 1).join("、") : "静卦");
        const text = rule
          .map((i) =>
            i === -1
              ? g.j
              : i === -2
                ? target.j
                : (move.length >= 4 && move.length <= 5 ? target : g).lines[i],
          )
          .join("　");
        const bodies = [
          "<p>" +
            (g.tag || g.image) +
            "</p><p>" +
            cats[key] +
            " · " +
            focus +
            "</p>",
          "<p>取辞参考 · " +
            text +
            "</p><p>" +
            move.map((i) => g.tips?.[i] || g.lines[i]).join("<br>") +
            "</p><p>之卦 · " +
            target.image +
            "</p>",
          "<p>自下向上 " +
            v.join("、") +
            "。六与九变，七与八不变。二动以上爻为主，四动取之卦静爻以下为主。三动并读两卦。</p>" +
            log.join("<br>"),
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
            ["简明解读", "深入分析", "学习原理"]
              .map((x, i) => btn("tab" + i, x))
              .join("") +
            '</div><section id="body"></section>' +
            btn("journal", "保存到易学日记"),
        );
        bodies.forEach((s, i) => click("tab" + i, () => html("body", s)));
        $("tab0").click();
        const privateText = value("question");
        click("journal", async () => {
          await set(
            "journal:" + Date.now(),
            [privateText, cats[key], summary, text, v.join(" ")].join("\n"),
          );
          $("journal").textContent = "✓";
        });
      }
      function step(manual = false) {
        if (v.length === 6) return;
        if (m === 1) {
          const r = stalks();
          v.push(r.value);
          log.push(
            r.log.map((x) => x[0] + "+" + x[1] + " → " + x[4]).join("，"),
          );
        } else {
          const c = coins();
          v.push(manual ? 6 + +value("real") : c.reduce((a, b) => a + b, 0));
          log.push(manual ? "手录 " + v.at(-1) : c.join("+"));
        }
        $("log").textContent = v.join(" · ");
        if (v.length === 6) finish();
      }
      click("once", () => step());
      click("record", () => step(true));
      click("auto", () => {
        while (v.length < 6) step();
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
            log = ["年月日 " + a + " · 加时 " + b];
          } else if (m === 3) v = numbers(+value("a"), +value("b"));
          else v = Array.from({ length: 6 }, (_, i) => 6 + +value("l" + i));
          finish();
        } catch {
          $("log").textContent = translate("请核对输入的日期或正整数");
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
