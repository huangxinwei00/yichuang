import { readCards, historyPage } from "./card-store";
import { localDay, taskKey } from "./card-progress";
import { engine } from "./card-practice";
import {
  dateText,
  due,
  percent,
  skill,
  skills,
  sequence,
} from "./card-learning";
import { report } from "./card-report";
import { handoffTraining, seals, titles } from "./card-home";
import type { Translate } from "./card-board-ui";
import type { Task } from "./card-types";
export async function showStudy(t: Translate) {
  if (document.getElementById("cg-study")) return;
  const doc = document.documentElement,
    base = doc.dataset.base!,
    root = doc.dataset.root!;
  const key = "gx:reportReturn:" + root;
  const box = document.createElement("dialog");
  box.id = "cg-study";
  box.className = "cg-panel";
  box.setAttribute("aria-label", t("卦牌研习", "卦牌研習"));
  document.body.append(box);
  box.onclose = () => {
    box.remove();
    document.getElementById("cg-open")?.focus({ preventScroll: true });
  };
  box.showModal();
  try {
    const book: { id: number; b: string; name: string }[] = await (
      await fetch(base + "book.json")
    ).json();
    const s = await readCards(engine(book)),
      today = localDay(),
      history = sequence(s);
    const name = (id: number) => book[id - 1].name,
      labels = titles(t),
      sealNames = seals(t);
    const tabs = t(
      "成长报告 识卦图 错题本 学习路径",
      "成長報告 識卦圖 錯題本 學習路徑",
    ).split(" ");
    const stages = t(
      "读懂卦画 双向识卦 错综互变 四图复原 长期温习",
      "讀懂卦畫 雙向識卦 錯綜互變 四圖復原 長期溫習",
    ).split(" ");
    const statuses = t(
      "尚未练习 待观察 优先巩固 继续练习 近期稳定",
      "尚未練習 待觀察 優先鞏固 繼續練習 近期穩定",
    ).split(" ");
    const taskName = (x: Task) =>
      labels[skills.indexOf(skill(x))] +
      " · " +
      (x.kind === "restore" ? x.slot : name(x.baseId)) +
      (x.kind === "change"
        ? " · " +
          [...x.mask]
            .flatMap((v, i) => (v === "1" ? ["初二三四五上"[i]] : []))
            .join("、") +
          t("爻动", "爻動")
        : "");
    const $ = (id: string) => box.querySelector<HTMLElement>("#" + id)!;
    const on = (id: string, f: () => unknown) => {
      const el = $(id);
      if (el) el.onclick = f;
    };
    const btn = (id: string, text: string, active = false) =>
      '<button id="' +
      id +
      '" class="' +
      (active ? "cg-main" : "") +
      '">' +
      text +
      "</button>";
    let tab = 0,
      n: 7 | 30 = 7,
      hard = false,
      cell = 3,
      page = 0,
      filter = 0,
      kind = 0,
      focus = "",
      scroll = 0;
    try {
      const v = JSON.parse(sessionStorage.getItem(key) || "null");
      sessionStorage.removeItem(key);
      if (v?.expires > Date.now()) {
        const integer = (x: number, max: number) =>
          Number.isInteger(x) && x >= 0 && x <= max ? x : 0;
        tab = integer(v.tab, 3);
        n = v.n === 30 ? 30 : 7;
        hard = v.hard === true;
        cell = integer(v.cell, 64) || 3;
        page = integer(v.page, s.runs.size);
        filter = integer(v.filter, 3);
        kind = integer(v.kind, 10);
        scroll = integer(v.scroll, 1e7);
        if (typeof v.focus === "string" && /^[a-z0-9-]+$/i.test(v.focus))
          focus = v.focus;
      }
    } catch {}
    function remember() {
      const f = (document.activeElement as HTMLElement)?.id;
      try {
        sessionStorage.setItem(
          key,
          JSON.stringify({
            tab,
            n,
            hard,
            filter,
            kind,
            cell,
            page,
            focus: f,
            scroll: Math.round(box.scrollTop),
            expires: Date.now() + 86400000,
          }),
        );
      } catch {}
    }
    function go(params: object = {}, mode = "practice") {
      remember();
      handoffTraining("study", mode, params);
    }
    const skillsList = [...s.runs.values()].sort(
      (a, b) => b.updated - a.updated || a.runId.localeCompare(b.runId),
    );
    const wrong = [...s.wrong.values()].sort(
      (a, b) =>
        (a.due ?? Infinity) - (b.due ?? Infinity) ||
        b.errors - a.errors ||
        taskKey(a.task).localeCompare(taskKey(b.task)),
    );
    const filterText = t(
      "全部 已到期 稍后复习 已掌握",
      "全部 已到期 稍後複習 已掌握",
    ).split(" ");
    const redo = t("重做原题", "重做原題");
    function draw() {
      const data = report(s, today, n, hard ? "challenge" : "independent");
      const current = s.days.get(today);
      const bar = (v: number) =>
        '<meter min="0" max="1" value="' + v + '"></meter>';
      const output = (x: number, count: number) =>
        count ? x + "/" + count + " · " + percent(x, count) : "—";
      const ready = due(s, today);
      const weak = data.scores
        .filter((x) => x.level === 2)
        .sort((a, b) => a.ratio - b.ratio)[0];
      const trend = data.scores
        .filter((x) => x.delta !== null)
        .sort((a, b) => b.delta! - a.delta!)[0];
      const change = (x: number) =>
        x === 0
          ? t("持平", "持平")
          : (x > 0 ? "＋" : "−") + Math.abs(x) + t(" 个百分点", " 個百分點");
      const home =
        '<div class="cg-row"><h2>' +
        t("卦牌研习", "卦牌研習") +
        "</h2>" +
        btn("cg-lang", doc.lang === "zh-Hant" ? "简体" : "繁體") +
        btn("cg-close", t("关闭", "關閉")) +
        '</div><div class="cg-tabs">' +
        tabs.map((x, i) => btn("cg-tab" + i, x, tab === i)).join("") +
        '</div><div class="cg-row">' +
        btn(
          "cg-today",
          t("今日任务 ", "今日任務 ") +
            (current
              ? current.completed.length + "/" + current.tasks.length
              : t("未开始", "未開始")),
        ) +
        btn("cg-due", t("到期 ", "到期 ") + ready.length) +
        (wrong.length
          ? "<span>" +
            t("已掌握 ", "已掌握 ") +
            wrong.filter((w) => w.due === null).length +
            "/" +
            wrong.length +
            "</span>"
          : "") +
        "</div>";
      let html = "";
      if (tab === 0) {
        html =
          '<div class="cg-row">' +
          btn("week", t("近 7 天", "近 7 天"), n === 7) +
          btn("month", t("近 30 天", "近 30 天"), n === 30) +
          btn(
            "difficulty",
            hard ? t("遮名挑战", "遮名挑戰") : t("独立档", "獨立檔"),
          ) +
          "</div><p>" +
          dateText(today - n) +
          " — " +
          dateText(today - 1) +
          " · " +
          t("完成 ", "完成 ") +
          data.calendar.filter((x) => x.done).length +
          t(" 天任务 · 新增双向 ", " 天任務 · 新增雙向 ") +
          data.newBoth +
          t(" 卦 · 首次掌握 ", " 卦 · 首次掌握 ") +
          data.newMastery +
          t(" 题", " 題") +
          "</p>" +
          "<p>" +
          (trend
            ? labels[skills.indexOf(trend.key)] + " " + change(trend.delta!)
            : t(
                "两期样本不足，暂不比较趋势。",
                "兩期樣本不足，暫不比較趨勢。",
              )) +
          (weak
            ? " · " +
              t("建议巩固 ", "建議鞏固 ") +
              labels[skills.indexOf(weak.key)]
            : t(" · 可补齐识卦方向", " · 可補齊識卦方向")) +
          "</p>" +
          '<div class="cg-bars">' +
          data.calendar
            .map(
              (d, i) =>
                '<button id="bar' +
                i +
                '" aria-label="' +
                dateText(d.day) +
                " " +
                d.count +
                "/" +
                d.target +
                '"><span style="height:' +
                (d.count / 16) * 100 +
                '%"></span><small>' +
                dateText(d.day).slice(-2) +
                "</small></button>",
            )
            .join("") +
          '</div><p id="dayInfo"></p>' +
          "<h3>" +
          t("十项能力 · 同日同题仅计首次", "十項能力 · 同日同題僅計首次") +
          "</h3><small>" +
          t(
            "两期各需 8 个样本、4 道不同题、至少 2 天。",
            "兩期各需 8 個樣本、4 道不同題、至少 2 天。",
          ) +
          "</small>" +
          data.scores
            .map(
              (x, i) =>
                '<details id="score' +
                i +
                '"><summary>' +
                labels[i] +
                "　" +
                bar(x.ratio) +
                "　" +
                output(x.good, x.count) +
                "　" +
                statuses[x.level] +
                "</summary><p>" +
                t("上期 ", "上期 ") +
                output(x.previous.good, x.previous.count) +
                (x.delta !== null ? " · " + change(x.delta) : "") +
                " · " +
                x.unique +
                t(" 道不同题 · ", " 道不同題 · ") +
                x.dates +
                t(" 天", " 天") +
                "</p>" +
                btn("practice" + i, t("专项练习", "專項練習")) +
                x.rows
                  .map(
                    (a) =>
                      "<p>" +
                      dateText(a.day) +
                      " · " +
                      taskName(a.task) +
                      " · " +
                      (a.result === "wrong"
                        ? t("错误", "錯誤")
                        : a.assisted
                          ? "受助"
                          : t("独立答对", "獨立答對")) +
                      "</p>",
                  )
                  .join("") +
                "</details>",
            )
            .join("");
      } else if (tab === 1) {
        const cells = data.cells,
          selected = cells[cell - 1],
          states = t("待练 单向 双向", "待練 單向 雙向").split(" ");
        html =
          "<p>" +
          states
            .map((v, i) => v + " " + cells.filter((x) => x.count === i).length)
            .join(" · ") +
          '</p><div class="cg-grid">' +
          cells
            .map((c) =>
              btn(
                "cell" + c.id,
                c.id + " " + name(c.id) + "<br>" + states[c.count],
                cell === c.id,
              ),
            )
            .join("") +
          "</div><p>" +
          name(cell) +
          " · " +
          labels[0] +
          " " +
          (selected.figure !== null ? dateText(selected.figure) : "—") +
          " · " +
          labels[1] +
          " " +
          (selected.name !== null ? dateText(selected.name) : "—") +
          "</p>" +
          btn("cg-cell", t("练这一卦", "練這一卦")) +
          btn("cg-related", t("关联错题", "關聯錯題"));
      } else if (tab === 3) {
        html =
          "<h3>" +
          t("学习印章 · 首次达成", "學習印章 · 首次達成") +
          '</h3><div class="cg-seals">' +
          data.seals
            .map(
              (x, i) =>
                '<div class="' +
                (x.day !== null ? "earned" : "") +
                '"><b>' +
                sealNames[i] +
                "</b><br>" +
                x.value +
                "/" +
                x.goal +
                " · " +
                (x.day === null ? t("未达成", "未達成") : dateText(x.day)) +
                "</div>",
            )
            .join("") +
          "</div>";
        const goals = t(
          "完成一轮正式训练 双向答对全部64卦 每类推演独立答对8个不同本卦 四盘各独立答对58格 一题通过五轮复习 累计七天完成今日任务",
          "完成一輪正式訓練 雙向答對全部64卦 每類推演獨立答對8個不同本卦 四盤各獨立答對58格 一題通過五輪複習 累計七天完成今日任務",
        ).split(" ");
        const recommended = ready.length
          ? 4
          : data.seals.slice(0, 4).findIndex((x) => x.day === null);
        html +=
          "<p>" +
          goals[5] +
          " · " +
          data.seals[5].value +
          "/7</p>" +
          stages
            .map(
              (v, i) =>
                '<div class="cg-stage"><strong>' +
                (recommended === i ? t("建议下一步 · ", "建議下一步 · ") : "") +
                (i + 1) +
                " " +
                v +
                "</strong><p>" +
                goals[i] +
                " · " +
                data.seals[i].value +
                "/" +
                data.seals[i].goal +
                "</p>" +
                (i === 2
                  ? data.relations
                      .map((v, j) => labels[j + 2] + " " + v.count + "/8")
                      .join("　")
                  : i === 3
                    ? data.boards
                        .map(
                          (d, j) => labels[j + 6] + (d === null ? " —" : " ✓"),
                        )
                        .join("　")
                    : "") +
                btn("path" + i, t("去练习", "去練習")) +
                "</div>",
            )
            .join("");
      } else {
        const choices = (id: string, values: string[], at: number) =>
          '<select id="' +
          id +
          '" aria-label="' +
          (id === "cg-type" ? t("按题型", "按題型") : t("按日期", "按日期")) +
          '">' +
          values
            .map(
              (v, i) =>
                "<option " +
                (at === i ? "selected" : "") +
                ">" +
                v +
                "</option>",
            )
            .join("") +
          "</select>";
        html =
          '<div class="cg-row">' +
          choices("cg-filter", filterText, filter) +
          choices("cg-type", [filterText[0], ...labels], kind) +
          btn("cg-more", t("更多筛选", "更多篩選")) +
          "</div>";
        const items = wrong
          .map((w, i) => {
            if (
              (kind && kind !== skills.indexOf(skill(w.task)) + 1) ||
              (filter &&
                filter !== (w.due === null ? 3 : w.due <= today ? 1 : 2))
            )
              return "";
            const times = history.filter(
              (a) => taskKey(a.task) === taskKey(w.task),
            );
            return (
              "<details><summary>" +
              taskName(w.task) +
              " · " +
              w.level +
              "/5 · " +
              (w.due === null ? filterText[3] : dateText(w.due)) +
              "</summary><p>" +
              times
                .map(
                  (a) =>
                    dateText(a.day) +
                    " " +
                    (a.result === "wrong" ? "×" : a.assisted ? "△" : "✓"),
                )
                .join("　") +
              "</p>" +
              btn("redo" + i, redo) +
              "</details>"
            );
          })
          .join("");
        html +=
          items ||
          "<p>" + t("这个分组暂无错题。", "這個分組暫無錯題。") + "</p>";
      }
      box.innerHTML =
        home +
        html +
        '<hr><details id="cg-history"><summary>' +
        t("完整历史", "完整歷史") +
        " · " +
        s.runs.size +
        '</summary><div id="cg-log"></div></details><div class="cg-row">' +
        btn("cg-backup", t("备份与恢复", "備份與恢復")) +
        btn("cg-clear", t("清空个人记录", "清空個人記錄")) +
        "</div>";
      on("cg-close", () => box.close());
      on("cg-lang", () => {
        remember();
        location.assign(
          (document.getElementById("language") as HTMLAnchorElement).href,
        );
      });
      function switchTab(i: number) {
        tab = i;
        draw();
        box.scrollTop = 0;
        $("cg-tab" + i).focus();
      }
      tabs.forEach((_, i) => on("cg-tab" + i, () => switchTab(i)));
      on("week", () => {
        n = 7;
        draw();
        $("week").focus();
      });
      on("month", () => {
        n = 30;
        draw();
        $("month").focus();
      });
      on("difficulty", () => {
        hard = !hard;
        draw();
        $("difficulty").focus();
      });
      on("cg-due", () => {
        filter = 1;
        kind = 0;
        switchTab(2);
      });
      on("cg-today", () => go({}, "today"));
      labels.forEach((_, i) =>
        on("practice" + i, () => go({ skill: i, hard })),
      );
      data.calendar.forEach((d, i) => {
        const show = () => {
          $("dayInfo").textContent =
            dateText(d.day) +
            " · " +
            d.count +
            "/" +
            d.target +
            (d.done ? " ✓" : "") +
            t(" · 加练 ", " · 加練 ") +
            d.extra +
            t(" · 排盘 ", " · 排盤 ") +
            d.boards;
        };
        on("bar" + i, show);
        if (tab === 0 && i === n - 1) show();
      });
      data.cells.forEach((c) =>
        on("cell" + c.id, () => {
          cell = c.id;
          draw();
          $("cell" + cell).focus();
        }),
      );
      on("cg-cell", () =>
        go({
          task: {
            kind: data.cells[cell - 1].figure === null ? "figure" : "name",
            baseId: cell,
          },
        }),
      );
      on("cg-related", () => go({ filter: cell }, "review"));
      on("cg-more", () => go({}, "review"));
      wrong.forEach((w, i) =>
        on("redo" + i, () => go({ task: w.task }, "redo")),
      );
      if (tab === 2) {
        $("cg-filter").onchange = () => {
          filter = ($("cg-filter") as HTMLSelectElement).selectedIndex;
          draw();
          $("cg-filter").focus();
        };
        $("cg-type").onchange = () => {
          kind = ($("cg-type") as HTMLSelectElement).selectedIndex;
          draw();
          $("cg-type").focus();
        };
      }
      on("path0", () => go({ skill: 0 }));
      on("path1", () => {
        cell =
          data.cells.find((c) => c.count === 1)?.id ??
          data.cells.find((c) => !c.count)?.id ??
          1;
        switchTab(1);
      });
      on("path2", () =>
        go({
          skill:
            2 +
            Math.max(
              0,
              data.relations.findIndex((r) => r.count < 8),
            ),
        }),
      );
      on("path3", () =>
        go({ skill: 6 + Math.max(0, data.boards.indexOf(null)) }),
      );
      on("path4", () => switchTab(2));
      async function load() {
        const runs = await historyPage(
          skillsList.map((r) => r.runId),
          page,
        );
        if (!$("cg-log")) return;
        $("cg-log").innerHTML =
          runs
            .map(
              (r) =>
                "<details><summary>" +
                new Date(r.updated).toLocaleDateString() +
                " · " +
                (r.layout
                  ? labels[skills.indexOf(r.layout)]
                  : r.source === "daily"
                    ? t("每日", "每日")
                    : r.source === "review"
                      ? t("复习", "複習")
                      : t("练习", "練習")) +
                " · " +
                r.attempts.length +
                "/" +
                (r.board?.slots.length ?? r.questions.length) +
                "</summary><p>" +
                (r.difficulty === "challenge"
                  ? t("遮名挑战", "遮名挑戰")
                  : t("独立档", "獨立檔")) +
                " · " +
                t("独立正确率 ", "獨立正確率 ") +
                output(
                  r.attempts.filter((a) => a.result === "independent").length,
                  r.attempts.length,
                ) +
                " · " +
                (r.timer
                  ? Math.floor(r.timer.ms / 1000) +
                    t(" 秒", " 秒") +
                    (r.timer.intact
                      ? ""
                      : t("（计时不完整）", "（計時不完整）"))
                  : t("未计时", "未計時")) +
                "</p>" +
                r.attempts
                  .map(
                    (a) =>
                      "<p>" +
                      dateText(a.day) +
                      " · " +
                      taskName(a.task) +
                      " · " +
                      name(a.choice) +
                      " " +
                      (a.result === "wrong" ? "×" : a.assisted ? "△" : "✓") +
                      "</p>",
                  )
                  .join("") +
                "</details>",
            )
            .join("") +
          (page > 0 ? btn("olderPrev", t("上一页", "上一頁")) : "") +
          " " +
          (page + 1) +
          " / " +
          Math.max(1, Math.ceil(skillsList.length / 12)) +
          " " +
          ((page + 1) * 12 < skillsList.length
            ? btn("olderNext", t("下一页", "下一頁"))
            : "");
        on("olderPrev", () => {
          page--;
          void load();
        });
        on("olderNext", () => {
          page++;
          void load();
        });
      }
      $("cg-history").ontoggle = () => {
        if (($("cg-history") as HTMLDetailsElement).open) void load();
      };
      on("cg-backup", () => {
        box.close();
        document.getElementById("pass")?.focus();
      });
      on("cg-clear", () => {
        box.close();
        document.getElementById("clear")?.click();
      });
    }
    draw();
    if (focus && $(focus)) {
      const details = $(focus).closest("details");
      if (details) details.open = true;
      $(focus).focus({ preventScroll: true });
      box.scrollTop = scroll;
    }
  } catch {
    box.textContent = t(
      "本机学习记录暂时无法读取。",
      "本機學習記錄暫時無法讀取。",
    );
    const close = document.createElement("button");
    close.textContent = t("关闭", "關閉");
    close.onclick = () => box.close();
    box.append(close);
  }
}
