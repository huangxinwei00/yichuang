import { achievements } from "./card-report";
import { home, seals } from "./card-home";
import {
  clock,
  plan,
  validCompletion,
  dayAttempts,
  percent,
  best,
  sequence,
  isEarly,
} from "./card-learning";
import {
  pref,
  goal,
  signal,
  quiet,
  settings,
  syncDensity,
} from "./card-feedback";
import { openDay } from "./card-store";
import type { Day } from "./card-records";
import { derive } from "./card-core";
import { board, shuffle } from "./card-board";
import { boardUI, type Translate } from "./card-board-ui";
import { engine, judge, kinds, layoutsList, makeTask } from "./card-practice";
import { localDay, tags, taskKey, type Wrong } from "./card-progress";
import { active, empty, fresh, type Run } from "./card-records";
import { labelWrong, readCards, save } from "./card-store";
import type { Layout, Task, Attempt } from "./card-types";
type Face = {
  id: number;
  binary: string;
  title: string;
  name: string;
  node: HTMLAnchorElement;
};
export function training(
  deck: Face[],
  t: Translate,
  current: () => { layout: Layout; id: number; offset: number },
  stop: () => void,
) {
  const dialog = document.getElementById("ct") as HTMLDialogElement;
  const e = engine(deck.map((c) => ({ id: c.id, b: c.binary }))),
    panel = boardUI();
  const $ = (id: string) => document.getElementById(id)!;
  const face = (i: number) => deck[i - 1];
  const svg = (i: number) => face(i).node.querySelector("svg")!.outerHTML;
  const mark = (i: number, blind = false) =>
    svg(i) + (blind ? "" : "<span>" + face(i).name + "</span>");
  const layouts = t(
    "文王卦序 先天方图 先天圆图 京房八宫",
    "文王卦序 先天方圖 先天圓圖 京房八宮",
  ).split(" ");
  const names = t(
    "看图认卦 看名选卦 错卦 综卦 互卦 变卦",
    "看圖認卦 看名選卦 錯卦 綜卦 互卦 變卦",
  ).split(" ");
  const tagNames = t(
    "暂不标记 卦名混淆 爻位看反 取爻有误 漏看动爻",
    "暫不標記 卦名混淆 爻位看反 取爻有誤 漏看動爻",
  ).split(" ");
  const tris = t("乾兑离震巽坎艮坤", "乾兌離震巽坎艮坤");
  const coord = (l: Layout, i: number) =>
    l === "square"
      ? "下" + tris[i >> 3] + "上" + tris[i % 8]
      : l === "palace"
        ? tris[i >> 3] +
          t("宫", "宮") +
          " " +
          t("本 一 二 三 四 五 游 归", "本 一 二 三 四 五 遊 歸").split(" ")[
            i % 8
          ]
        : l === "circle"
          ? t("顺时针", "順時針") + (i + 1)
          : i < 30
            ? t("上经", "上經")
            : t("下经", "下經");
  const layoutName = (l: Layout) => layouts[layoutsList.indexOf(l)];
  const title = (task: Task) =>
    task.kind === "restore"
      ? layoutName(task.layout) +
        " · " +
        task.slot +
        " · " +
        coord(task.layout, task.slot - 1)
      : names[kinds.indexOf(task.kind)] +
        (task.kind === "figure" ? "" : " · " + face(task.baseId).title) +
        (task.kind === "change"
          ? " · " +
            [...task.mask]
              .flatMap((v, i) => (v === "1" ? ["初二三四五上"[i]] : []))
              .join("、") +
            t("爻动", "爻動")
          : "");
  const btn = (id: string, label: string, disabled = false, primary = false) =>
    '<button id="' +
    id +
    '" ' +
    (disabled ? "disabled " : "") +
    (primary ? 'class="ct-primary"' : "") +
    ">" +
    label +
    "</button>";
  const select = (id: string, label: string, list: string[], index = 0) =>
    "<label>" +
    label +
    ' <select id="' +
    id +
    '">' +
    list
      .map(
        (x, i) =>
          "<option " + (i === index ? "selected" : "") + ">" + x + "</option>",
      )
      .join("") +
    "</select></label>";
  const idx = (id: string) => ($(id) as HTMLSelectElement).selectedIndex;
  const on = (id: string, fn: () => unknown) => {
    const el = $(id);
    if (el)
      el.onclick = () => {
        if (!busy) fn();
      };
  };
  const dayText = (n: number | null) =>
    n === null
      ? t("已掌握", "已掌握")
      : new Date(n * 86400000).toISOString().slice(0, 10);
  let state = empty(),
    r: Run,
    busy = false,
    temporary = false,
    compare = false,
    paused = false,
    immersive = true,
    feedback = false,
    origin = "",
    reviewKey = "",
    reviewTop = 0,
    from = "",
    mode = "",
    pausedOnSave = false;
  let single = false,
    layout: Layout = "king",
    level = 1,
    part = 0,
    kind = 0;
  const filters = [0, 0, 0, 0, 0, 0];
  const status = () =>
    temporary
      ? t("临时练习 · 未保存", "臨時練習 · 未儲存")
      : compare
        ? t("对照练习 · 不计分", "對照練習 · 不計分")
        : mode === "run"
          ? t("已保存在本机", "已儲存在本機")
          : t("仅保存在本机", "僅儲存在本機");
  const watch = clock();
  let ticker = 0,
    unlocked = "",
    backToReport = false;
  const duration = (ms: number) =>
    Math.floor(ms / 60000) +
    "∶" +
    String(Math.floor(ms / 1000) % 60).padStart(2, "0");
  function stopClock() {
    window.clearInterval(ticker);
    return watch.stop();
  }
  function paintClock() {
    if (!r.timer || paused || r.done || feedback || document.hidden) return;
    watch.resume();
    const label = document.createElement("span");
    label.id = "cg-clock";
    label.setAttribute("aria-live", "off");
    $("ct-status").after(label);
    const update = () => (label.textContent = duration(watch.value()));
    update();
    window.clearInterval(ticker);
    ticker = window.setInterval(update, 500);
  }
  function returnStudy() {
    location.assign(document.documentElement.dataset.base + "me/");
  }
  function startRecent(x: Run) {
    origin = "ct-resume";
    compare = false;
    reviewKey = "";
    stop();
    start(x, true);
  }
  async function daily(d: Day, extend = false) {
    if (busy) return;
    origin = "cg-start";
    stop();
    compare = false;
    reviewKey = "";
    const today = localDay();
    if (d.day !== today) d = plan(state, today, goal(), () => 0.5);
    const existed = state.days.has(today);
    if (!temporary) {
      busy = true;
      try {
        state = await openDay(e, d, pref("cardTimer") === "on", extend);
      } catch {
        temporary = true;
      }
      busy = false;
    }
    refresh();
    if (temporary) {
      const x = fresh("daily", "independent");
      x.questions = d.tasks
        .filter((z) => !d.completed.includes(taskKey(z)))
        .map((z) => e.question(z));
      if (x.questions.length) start(x);
      return;
    }
    const x = [...state.runs.values()].find(
      (x) => !x.done && x.planDay === today,
    );
    if (
      x &&
      state.days.get(today)!.completed.length <
        state.days.get(today)!.tasks.length
    ) {
      start(x, true, undefined, !existed);
    }
  }
  function dailyEntry(extend = false) {
    const today = localDay(),
      d = state.days.get(today);
    if (d && d.completed.length === d.tasks.length) {
      config(false);
      return;
    }
    void daily(
      d
        ? extend
          ? plan(state, today, Math.max(goal(), d.tasks.length), Math.random, d)
          : d
        : plan(state, today, goal(), () => 0.5),
      extend,
    );
  }
  function practiceFromStudy(s: {
    mode: string;
    task?: Task;
    skill?: number;
    filter?: number;
    hard?: boolean;
  }) {
    if (s.mode === "today") {
      dailyEntry();
      return;
    }
    if (s.hard) level = 2;
    if (s.task) {
      try {
        const q = e.question(s.task);
        const x = fresh(
          s.mode === "redo" ? "review" : "practice",
          "independent",
        );
        x.questions = [q];
        start(x);
      } catch {
        config(false);
      }
    } else if (
      s.skill !== undefined &&
      Number.isInteger(s.skill) &&
      s.skill >= 0 &&
      s.skill < 10
    ) {
      if (s.skill >= 6) {
        layout = layoutsList[s.skill - 6];
        config(true);
      } else {
        kind = s.skill + 1;
        config(false);
      }
    } else {
      if (
        Number.isInteger(s.filter) &&
        Number(s.filter) >= 1 &&
        Number(s.filter) <= 64
      )
        filters[3] = s.filter!;
      reviews();
    }
  }
  function refresh() {
    home(
      $("cg-home"),
      state,
      t,
      temporary,
      daily,
      (review) => (review ? openDue() : open("ct-mixed")),
      startRecent,
    );
    const unfinished = [...state.runs.values()].filter(
      (x) => !x.done && x.planDay === undefined,
    );
    $("ct-resume").hidden = !unfinished.length;
    $("ct-resume").textContent =
      t("继续练习", "繼續練習") + " · " + unfinished.length;
    $("ct-review").textContent =
      t("卦牌错题本", "卦牌錯題本") + " · " + state.wrong.size;
    return unfinished;
  }
  async function load() {
    try {
      state = await readCards(e);
      temporary = false;
    } catch {
      temporary = true;
    }
    refresh();
  }
  function frame(heading: string, html: string, inRun = false) {
    panel.stop();
    dialog.classList.toggle("immersive", inRun && immersive);
    dialog.innerHTML =
      '<div class="ct-row"><h2 id="ct-title" tabindex="-1">' +
      heading +
      "</h2>" +
      (inRun && !paused
        ? btn("pause", t("暂停", "暫停")) +
          btn(
            "screen",
            immersive ? t("退出沉浸", "退出沉浸") : t("进入沉浸", "進入沉浸"),
          )
        : "") +
      btn(
        "leave",
        inRun ? t("退出练习", "退出練習") : t("返回探索", "返回探索"),
      ) +
      '</div><p role="status" id="ct-status">' +
      status() +
      '</p><div id="ct-body">' +
      html +
      "</div>";
    if (!dialog.open) dialog.showModal();
    $("ct-title").focus({ preventScroll: true });
    on("leave", leave);
    if (inRun && !paused) {
      const prefs = document.createElement("button");
      prefs.textContent = t("设置", "設定");
      prefs.id = "cg-inprefs";
      $("leave").before(prefs);
      prefs.onclick = () => {
        pause();
        settings(t, () => {
          $("go")?.focus();
        });
      };
    }
    on("pause", pause);
    on("screen", () => {
      immersive = !immersive;
      render();
    });
    if (from === "daily" && !inRun) from = "";
    if (from && !inRun) {
      const a = document.createElement("a");
      a.href = document.documentElement.dataset.base + from + "/";
      a.textContent =
        from === "me"
          ? t("返回书房", "返回書房")
          : t("返回练习中心", "返回練習中心");
      dialog.append(a);
    }
  }
  async function leave() {
    if (busy) return;
    stopClock();
    quiet();
    if (mode === "run" && r.timer && !r.done && !paused) {
      paused = true;
      await commit({ ...r });
      if (String(mode) === "error") return;
    }
    if (backToReport) {
      returnStudy();
      return;
    }
    if (from === "daily" && mode === "run") {
      location.assign(document.documentElement.dataset.base + "daily/");
      return;
    }
    panel.stop();
    if (mode === "run" && reviewKey) {
      reviews();
      return;
    }
    if (mode === "run" && from && r.done) {
      location.assign(document.documentElement.dataset.base + from + "/");
      return;
    }
    mode = "";
    from = "";
    dialog.close();
    dialog.replaceChildren();
    $(origin)?.focus({ preventScroll: true });
    refresh();
  }
  function pause() {
    if (mode !== "run" || paused) return;
    if (busy) {
      pausedOnSave = true;
      return;
    }
    paused = true;
    stopClock();
    quiet();
    render();
    if (r.timer && !r.done) void commit({ ...r });
  }
  dialog.oncancel = (ev) => {
    ev.preventDefault();
    if (mode === "run" && !paused) pause();
    else leave();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      quiet();
      pause();
    } else if (mode === "review") reviews();
    else if (!dialog.open) void load();
  });
  function start(x: Run, keep = false, restart?: Run, initialDay = false) {
    panel.reset();
    r = structuredClone(x);
    unlocked = "";
    if (!keep && !compare && pref("cardTimer") === "on")
      r.timer = { ms: 0, running: false, intact: true };
    watch.reset(r.timer?.ms);
    if (keep && r.timer?.running) r.timer.intact = false;
    paused = !!(keep && r.timer && !initialDay);
    pausedOnSave = false;
    immersive = true;
    feedback = r.done;
    mode = "run";
    dialog.scrollTop = 0;
    if (keep && initialDay && r.timer) void commit({ ...r });
    else if (keep || compare || temporary) render();
    else commit(r, undefined, restart);
  }
  async function commit(
    next: Run,
    focus?: string,
    restart?: Run,
    retry = false,
  ) {
    if (busy) return;
    const submitting = next.attempts.length > r.attempts.length;
    if (!retry) {
      if (next.timer)
        next.timer = {
          ...next.timer,
          ms: stopClock(),
          running: !paused && !feedback && !next.done,
        };
      next.updated = Math.max(Date.now(), next.updated);
    }
    if (submitting && (temporary || compare)) void signal("submit");
    if (temporary || compare || r.done) {
      r = next;
      render(focus);
      return;
    }
    busy = true;
    if (dialog.open) dialog.setAttribute("inert", "");
    try {
      const previous = submitting ? achievements(state).seals : [];
      state = await save(e, next, restart, state.runs.get(next.runId));
      if (submitting) {
        void signal("submit");
        unlocked = achievements(state)
          .seals.flatMap((s, i) =>
            s.day !== null && previous[i]?.day === null ? [seals(t)[i]] : [],
          )
          .join(" · ");
      }
      r = structuredClone(state.runs.get(next.runId)!);
      refresh();
      if (pausedOnSave) {
        pausedOnSave = false;
        paused = true;
      }
    } catch {
      busy = false;
      dialog.removeAttribute("inert");
      mode = "error";
      frame(
        t("进度未保存", "進度未儲存"),
        "<p>" +
          t(
            "本机写入失败或其他页面已更新。重试不会重复计分。",
            "本機寫入失敗或其他頁面已更新。重試不會重複計分。",
          ) +
          "</p>" +
          btn("retry", t("重试", "重試")) +
          btn("reload", t("重新载入", "重新載入")) +
          btn("temp", t("仅临时继续", "僅臨時繼續")),
      );
      on("retry", () => {
        mode = "run";
        commit(next, focus, restart, true);
      });
      on("reload", async () => {
        await load();
        resume();
      });
      on("temp", () => {
        temporary = true;
        mode = "run";
        r = next;
        render();
      });
      return;
    }
    busy = false;
    dialog.removeAttribute("inert");
    render(focus);
  }
  function resume() {
    mode = "resume";
    reviewKey = "";
    compare = false;
    const runs = refresh().sort((a, b) => b.updated - a.updated);
    frame(
      t("继续练习", "繼續練習"),
      runs
        .map((x, i) =>
          btn(
            "resume" + i,
            x.board
              ? layoutName(x.layout!) +
                  " · " +
                  x.board.slots.filter(Boolean).length +
                  "/" +
                  x.board.slots.length
              : t("第", "第") +
                  (x.attempts.length + 1) +
                  " / " +
                  x.questions.length +
                  " · " +
                  title(x.questions[x.attempts.length].task),
          ),
        )
        .join(" ") || t("没有未完成的练习", "沒有未完成的練習"),
    );
    runs.forEach((x, i) => on("resume" + i, () => start(x, true)));
  }
  function config(isBoard: boolean) {
    mode = "config";
    compare = false;
    reviewKey = "";
    const old = active(state, layout);
    const levelPicker = select(
      "level",
      t("难度", "難度"),
      t("对照练习 独立练习 遮名挑战", "對照練習 獨立練習 遮名挑戰").split(" "),
      level,
    );
    const groups = Array.from(
      { length: 8 },
      (_, i) => String(8 * i + 1) + "–" + (8 * i + 8),
    );
    frame(
      isBoard
        ? t("排盘复原", "排盤復原")
        : single
          ? face(current().id).title
          : t("专项训练", "專項訓練"),
      (isBoard
        ? "<p>" +
          layoutsList
            .map(
              (l, i) =>
                layouts[i] +
                " " +
                (active(state, l)?.board?.slots.filter(Boolean).length || 0) +
                "/64",
            )
            .join("　") +
          "</p>"
        : "") +
        '<div class="ct-options">' +
        (isBoard
          ? select(
              "layout",
              t("排法", "排法"),
              layouts,
              layoutsList.indexOf(layout),
            ) + select("part", t("八张范围", "八張範圍"), groups, part)
          : select(
              "kind",
              t("题型", "題型"),
              [t("综合", "綜合"), ...names],
              kind,
            )) +
        levelPicker +
        "</div><p>" +
        t(
          "对照不计成绩。独立练习使用提示后单独计分。挑战隐藏牌名。",
          "對照不計成績。獨立練習使用提示後單獨計分。挑戰隱藏牌名。",
        ) +
        '</p><div class="ct-row">' +
        (isBoard
          ? btn("eight", t("练八张", "練八張"), false, true) +
            (old && level
              ? btn(
                  "continue",
                  t("续全盘", "續全盤") +
                    " · " +
                    old.board!.slots.filter(Boolean).length +
                    "/64",
                ) + btn("new", t("重开全盘", "重開全盤"))
              : btn("full", t("练全盘", "練全盤")))
          : btn(
              "begin",
              single ? t("开始练习", "開始練習") : t("开始八题", "開始八題"),
              false,
              true,
            )) +
        "</div>",
    );
    $("level").onchange = () => {
      level = idx("level");
      config(isBoard);
    };
    if (isBoard) {
      $("layout").onchange = () => {
        layout = layoutsList[idx("layout")];
        config(true);
      };
      $("part").onchange = () => (part = idx("part"));
      on("continue", () => start(old!, true));
      on("new", () => {
        if (confirm(t("仅重开这一盘？", "僅重開這一盤？"))) newBoard(64, old);
      });
      on("eight", () => newBoard(8));
      on("full", () => newBoard(64));
    } else {
      $("kind").onchange = () => (kind = idx("kind"));
      on("begin", () => {
        compare = level === 0;
        const x = fresh("practice", level === 2 ? "challenge" : "independent");
        const ids = shuffle(deck.map((c) => c.id));
        x.questions = Array.from(
          { length: single ? (kind ? 1 : 6) : 8 },
          (_, i) =>
            e.question(
              makeTask(
                kinds[kind ? kind - 1 : i % 6],
                single ? current().id : ids[i],
                level === 2,
              ),
            ),
        );
        start(x);
      });
    }
  }
  function newBoard(n: number, old?: Run) {
    compare = level === 0;
    const x = fresh("board", level === 2 ? "challenge" : "independent");
    x.layout = layout;
    x.board = board(e.maps[layout].order, n === 8 ? part * 8 : 0, n);
    start(x, false, old);
  }
  function attempt(
    task: Task,
    choice: number,
    assisted: boolean,
    index: number,
  ): Attempt {
    if (task.kind !== "restore" && hasSeen(taskKey(task))) assisted = true;
    return {
      task,
      followup:
        r.source === "review" &&
        (isEarly(state.wrong.get(taskKey(task)), localDay()) ||
          hasSeen(taskKey(task))),
      choice,
      assisted,
      index,
      runId: r.runId,
      submittedAt: Date.now(),
      day: localDay(),
      source: r.source,
      difficulty: r.difficulty,
      result: judge(choice, e.answer(task), assisted),
    };
  }
  function missed() {
    const x = fresh("review", "independent");
    x.questions = r.attempts
      .filter((a) => a.result === "wrong")
      .map((a) => e.question(a.task));
    if (x.questions.length) {
      reviewKey = "";
      start(x);
    }
  }
  function suggest() {
    if (!r.board || !r.done || temporary || compare) return "";
    const counts = new Set<number>();
    for (const x of state.runs.values()) {
      if (
        !x.done ||
        x.layout !== r.layout ||
        !x.board ||
        x.difficulty !== "independent"
      )
        continue;
      const correct = x.attempts.filter(
        (a) => a.result === "independent",
      ).length;
      if (x.board.slots.length === 64 && correct >= 58)
        return t(
          "独立复原已达 58 格，可以尝试遮名挑战。",
          "獨立復原已達 58 格，可以嘗試遮名挑戰。",
        );
      if (x.board.slots.length === 8 && correct >= 7) counts.add(x.board.start);
    }
    return counts.size >= 2
      ? t(
          "两组八张练习均独立答对至少七格，可以试试全盘。",
          "兩組八張練習均獨立答對至少七格，可以試試全盤。",
        )
      : "";
  }
  function summary() {
    const d = r.planDay === undefined ? undefined : state.days.get(r.planDay);
    const a =
        d && validCompletion(d) ? dayAttempts(d, sequence(state)) : r.attempts,
      score = (v: string) => a.filter((x) => x.result === v).length;
    const good = compare ? 0 : score("independent"),
      help = score("assisted") + (compare ? score("independent") : 0);
    return (
      '<p class="ct-score">' +
      (compare ? t("对照", "對照") : t("首次成绩", "首次成績")) +
      " · " +
      (good + help) +
      " / " +
      a.length +
      " · " +
      t("独立", "獨立") +
      " " +
      good +
      " · " +
      t("受助", "受助") +
      " " +
      help +
      " · " +
      t("错题", "錯題") +
      " " +
      score("wrong") +
      "</p>" +
      (compare
        ? ""
        : "<p>" +
          t("独立正确率 ", "獨立正確率 ") +
          percent(good, a.length) +
          " · " +
          (r.timer
            ? duration(r.timer.ms) +
              (r.timer.intact ? "" : t("（计时不完整）", "（計時不完整）"))
            : t("未计时", "未計時")) +
          "</p>") +
      (temporary || compare ? "" : recordText()) +
      suggest() +
      (score("wrong") ? btn("missed", t("只练错题", "只練錯題")) : "")
    );
  }
  function recordText() {
    if (r.planDay !== undefined && r.attempts.length < r.questions.length)
      return (
        "<p>" +
        t("已跨日，当前答案计入提交日。", "已跨日，當前答案計入提交日。") +
        "</p>"
      );
    const b = best(state, r);
    return (
      "<p>" +
      t("同条件最佳 ", "同條件最佳 ") +
      Math.round(100 * b.highest) +
      "%" +
      (b.fastest === undefined
        ? ""
        : " · " + t("最快全对 ", "最快全對 ") + duration(b.fastest)) +
      "</p>"
    );
  }
  function render(focus?: string) {
    const top = dialog.scrollTop;
    if (paused) {
      frame(
        t("已暂停", "已暫停"),
        btn("go", t("继续", "繼續"), false, true),
        true,
      );
      on("go", () => {
        paused = false;
        if (r.timer && !feedback && !r.done) void commit({ ...r });
        else render();
      });
      $("go").focus();
      return;
    }
    if (r.board) {
      const b = r.board,
        l = r.layout!,
        n = b.slots.length;
      frame(
        layoutName(l) +
          " · " +
          (n === 8 ? t("八张", "八張") : t("全盘", "全盤")),
        (r.done
          ? summary() +
            (b.slots.every((v, i) => v === e.maps[l].order[b.start + i])
              ? "<strong>" + t("已复原", "已復原") + "</strong>"
              : "") +
            btn("finish", t("完成", "完成"))
          : "") + '<div id="board-ui"></div>',
        true,
      );
      on("finish", leave);
      panel.render($("board-ui"), {
        r,
        order: e.maps[l].order,
        t,
        coordinate: (i) => coord(l, i),
        mark,
        compare,
        save: (next, where) => {
          if (next === b || r.done) {
            r.board = next;
            render(where);
          } else commit({ ...r, board: next }, where);
        },
        submit: () => {
          if (b.slots.includes(0) || r.done) return;
          const attempts = b.slots.map((v, i) =>
            attempt(
              { kind: "restore", layout: l, slot: b.start + i + 1 },
              v,
              b.hints[i],
              i,
            ),
          );
          dialog.scrollTop = 0;
          commit({ ...r, done: true, attempts });
        },
        reset: () => {
          if (!confirm(t("确认重开当前盘？", "確認重開當前盤？"))) return;
          layout = l;
          part = b.start / 8;
          level = compare ? 0 : r.difficulty === "challenge" ? 2 : 1;
          if (n === 8 && !temporary && !compare) {
            panel.reset();
            commit({ ...r, board: board(e.maps[l].order, b.start, 8) });
          } else newBoard(n, n === 64 ? r : undefined);
        },
      });
    } else question();
    if (unlocked && (r.done || feedback))
      $("ct-status").append(" · " + t("获得印章 ", "獲得印章 ") + unlocked);
    paintClock();
    on("missed", missed);
    dialog.scrollTop = top;
    if (focus) {
      const el = dialog.querySelector<HTMLElement>(focus);
      el?.focus({ preventScroll: true });
      if (el && el.matches("[data-pos]"))
        el.scrollIntoView({ block: "nearest" });
    }
  }
  function question() {
    const i = r.attempts.length - (feedback ? 1 : 0),
      q = r.questions[i],
      task = q.task,
      answer = e.answer(task);
    const source = task.kind === "restore" ? 0 : task.baseId;
    const rule = {
      figure: t(
        "从下向上读，先认下卦，再认上卦。",
        "從下向上讀，先認下卦，再認上卦。",
      ),
      name: t("上卦看上三爻，下卦看下三爻。", "上卦看上三爻，下卦看下三爻。"),
      inner: t(
        "二三四爻为下卦，三四五爻为上卦。",
        "二三四爻為下卦，三四五爻為上卦。",
      ),
      opposite: t("六爻阴阳全部互换。", "六爻陰陽全部互換。"),
      reverse: t("初上、二五、三四互换。", "初上、二五、三四互換。"),
      change: t(
        "从下向上，只有指定的动爻阴阳互换。",
        "從下向上，只有指定的動爻陰陽互換。",
      ),
      restore: t(
        "按图中固定位置回想应放的牌。",
        "按圖中固定位置回想應放的牌。",
      ),
    }[task.kind];
    const a = r.attempts[i],
      w = state.wrong.get(taskKey(task));
    const hiddenName =
      task.kind === "name" ||
      (task.kind !== "figure" && r.difficulty === "challenge");
    const prompt =
      "<h3>" +
      title(task) +
      "</h3>" +
      (source && task.kind !== "name" ? svg(source) : "");
    const options = q.options
      .map(
        (n, j) =>
          '<button id="opt' +
          j +
          '" aria-pressed="' +
          (r.choice === n) +
          '">' +
          (task.kind === "figure"
            ? face(n).title
            : hiddenName
              ? svg(n)
              : mark(n)) +
          "</button>",
      )
      .join("");
    const result = () =>
      "<h3>" +
      (a.result === "wrong"
        ? t("再看看", "再看看")
        : a.assisted
          ? t("提示后答对", "提示後答對")
          : t("答对了", "答對了")) +
      '</h3><div class="ct-row">' +
      t("选择", "選擇") +
      " " +
      mark(a.choice) +
      " → " +
      t("答案", "答案") +
      " " +
      mark(answer) +
      "</div><p>" +
      rule +
      "</p>" +
      btn("flipAnswer", t("翻牌看卦义", "翻牌看卦義")) +
      btn("showSteps", t("看分步演示", "看分步演示")) +
      '<div id="afterQ" role="status"></div>' +
      (w && !compare && !temporary
        ? "<p>" +
          t("最近误选", "最近誤選") +
          " · " +
          face(w.last).title +
          " · " +
          w.level +
          "/5 · " +
          dayText(w.due) +
          "</p>" +
          select("tag", t("错因", "錯因"), tagNames, tags.indexOf(w.tag))
        : "") +
      (r.planDay !== undefined && a.day !== r.planDay
        ? "<p>" +
          t(
            "已跨日，本题计入今天，昨日清单已结束。",
            "已跨日，本題計入今天，昨日清單已結束。",
          ) +
          "</p>"
        : "") +
      (r.done ? summary() : "") +
      btn(
        "nextQ",
        r.done ? t("完成", "完成") : t("下一题", "下一題"),
        false,
        true,
      );
    frame(
      t("第", "第") +
        (i + 1) +
        " / " +
        r.questions.length +
        " " +
        t("题", "題"),
      '<div class="ct-question">' +
        prompt +
        (feedback
          ? result()
          : '<div class="ct-options">' +
            options +
            "</div>" +
            (r.hint || compare
              ? "<p>" + rule + "</p>"
              : r.difficulty === "challenge"
                ? ""
                : btn("help", t("规则提示", "規則提示"))) +
            btn("submit", t("确认提交", "確認提交"), !r.choice, true)) +
        "</div>",
      true,
    );
    if (feedback) {
      let step = 0;
      on("flipAnswer", () => {
        const content = face(answer).node.querySelector("template")!.content;
        const box = $("afterQ");
        step = 0;
        box.replaceChildren(content.cloneNode(true));
        if (
          !matchMedia("(prefers-reduced-motion: reduce)").matches &&
          document.documentElement.dataset.motion !== "off"
        )
          box.animate(
            [{ transform: "rotateY(75deg)" }, { transform: "none" }],
            { duration: 260 },
          );
      });
      on("showSteps", () => {
        const box = $("afterQ"),
          bit = face(answer).binary;
        const op = task.kind;
        const from =
          op === "inner" ||
          op === "opposite" ||
          op === "reverse" ||
          op === "change"
            ? derive(
                face(source).binary,
                op,
                op === "change" ? task.mask : undefined,
              ).from
            : [1, 2, 3, 4, 5, 6];
        const labels = "初二三四五上";
        const at = step % 6;
        if (!at) box.replaceChildren();
        const line = document.createElement("p");
        line.textContent =
          labels[from[at] - 1] +
          " → " +
          labels[at] +
          " · " +
          (bit[at] === "1" ? t("阳", "陽") : t("阴", "陰")) +
          (op === "change" && task.mask[at] === "1" ? t(" · 动", " · 動") : "");
        const glyph = document.createElement("span");
        glyph.className = "ct-line";
        glyph.dataset.value = bit[at];
        glyph.setAttribute("aria-hidden", "true");
        line.prepend(glyph);
        box.prepend(line);
        step++;
        $("showSteps").textContent =
          step % 6
            ? t("下一爻", "下一爻") + " " + (step % 6) + "/6"
            : t("重新演示", "重新演示");
      });
      on("nextQ", () => {
        if (r.done) {
          leave();
          return;
        }
        feedback = false;
        if (
          r.planDay !== undefined &&
          r.attempts.length === 8 &&
          r.questions.length > 8
        ) {
          paused = true;
          render();
          return;
        }
        if (r.timer) void commit({ ...r });
        else render();
      });
      if ($("tag"))
        $("tag").onchange = async () => {
          busy = true;
          try {
            state = await labelWrong(e, taskKey(task), tags[idx("tag")]);
          } catch {
            $("ct-status").textContent = t("标签未保存", "標籤未儲存");
          } finally {
            busy = false;
          }
        };
      return;
    }
    q.options.forEach((choice, j) =>
      on("opt" + j, () => commit({ ...r, choice }, "#opt" + j)),
    );
    on("help", () => commit({ ...r, hint: true }));
    on("submit", () => {
      if (!r.choice || feedback) return;
      feedback = true;
      const attempts = [...r.attempts, attempt(task, r.choice, r.hint, i)];
      commit({
        ...r,
        attempts,
        choice: 0,
        hint: false,
        done:
          attempts.length === r.questions.length ||
          (r.planDay !== undefined && attempts.at(-1)!.day !== r.planDay),
      });
    });
  }
  function reviews() {
    mode = "review";
    compare = false;
    const today = localDay();
    const rows = [...state.wrong.values()].sort(
      (a, b) =>
        (a.due ?? Infinity) - (b.due ?? Infinity) ||
        b.errors - a.errors ||
        taskKey(a.task).localeCompare(taskKey(b.task)),
    );
    const group = (w: Wrong) => (w.due === null ? 3 : w.due <= today ? 1 : 2);
    const statusList = t(
      "全部 今日到期 稍后复习 已掌握",
      "全部 今日到期 稍後複習 已掌握",
    )
      .split(" ")
      .map((s, i) => s + " " + rows.filter((w) => !i || group(w) === i).length);
    const any = t("全部", "全部");
    const lists = [
      statusList,
      [any, ...names, t("复原", "復原")],
      [any, ...layouts],
      [any, ...deck.map((c) => c.title)],
      [any, ..."初二三四五上"],
      [any, ...tagNames],
    ];
    const labels = t(
      "排期 题型 排法 本卦 动爻 标签",
      "排期 題型 排法 本卦 動爻 標籤",
    ).split(" ");
    const [g, k, l, id, m, tag] = filters;
    const visible = rows.filter((w) => {
      const x = w.task;
      return (
        (!g || group(w) === g) &&
        (!k || (x.kind === "restore" ? 7 : kinds.indexOf(x.kind) + 1) === k) &&
        (!l || (x.kind === "restore" && x.layout === layoutsList[l - 1])) &&
        (!id || (x.kind === "restore" ? e.answer(x) : x.baseId) === id) &&
        (!m || (x.kind === "change" && x.mask[m - 1] === "1")) &&
        (!tag || tags[tag - 1] === w.tag)
      );
    });
    const prev = reviewKey;
    reviewKey = "";
    frame(
      t("卦牌错题本", "卦牌錯題本"),
      '<div class="ct-options">' +
        lists
          .map((list, i) => select("filter" + i, labels[i], list, filters[i]))
          .join("") +
        "</div><p>" +
        t("提前练习或使用提示不会晋级。", "提前練習或使用提示不會晉級。") +
        "</p>" +
        (visible
          .map(
            (w, i) =>
              "<p>" +
              btn(
                "redo" + i,
                title(w.task) +
                  " · " +
                  w.level +
                  "/5 · " +
                  dayText(w.due) +
                  (w.due !== null && w.due < today
                    ? " · " + t("逾期", "逾期") + (today - w.due) + "天"
                    : ""),
              ) +
              " " +
              btn("peek" + i, t("看答案", "看答案")) +
              "</p>",
          )
          .join("") || t("暂无符合条件的错题", "暫無符合條件的錯題")),
    );
    lists.forEach(
      (_, i) =>
        ($("filter" + i).onchange = () => {
          filters[i] = idx("filter" + i);
          reviews();
          $("filter" + i).focus();
        }),
    );
    visible.forEach((w, i) => {
      on("redo" + i, () => {
        reviewTop = dialog.scrollTop;
        reviewKey = taskKey(w.task);
        const x = fresh("review", "independent");
        x.questions = [e.question(w.task)];
        x.hint = hasSeen(reviewKey);
        start(x);
      });
      on("peek" + i, () => {
        const key = seenKey(taskKey(w.task));
        seen.add(key);
        try {
          sessionStorage.setItem(key, "1");
        } catch {}
        $("peek" + i).textContent = face(e.answer(w.task)).title;
      });
    });
    if (prev) {
      dialog.scrollTop = reviewTop;
      (
        $("redo" + visible.findIndex((w) => taskKey(w.task) === prev)) ||
        $("filter0")
      ).focus({ preventScroll: true });
    }
  }
  const seen = new Set<string>();
  const seenKey = (task: string) =>
    "gx:peek:" +
    document.documentElement.dataset.root +
    ":" +
    task +
    ":" +
    localDay();
  function hasSeen(task: string) {
    const key = seenKey(task);
    try {
      return seen.has(key) || sessionStorage.getItem(key) === "1";
    } catch {
      return seen.has(key);
    }
  }
  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted && mode !== "run") void load();
  });
  function openDue() {
    filters.fill(0);
    filters[0] = 1;
    return open("ct-review");
  }
  async function open(id: string) {
    origin = id;
    busy = true;
    stop();
    await load();
    busy = false;
    single = id === "ct-one";
    layout = current().layout;
    part = current().offset;
    level = 1;
    kind = 0;
    paused = false;
    if (id === "ct-resume") resume();
    else if (id === "ct-review") reviews();
    else config(id === "ct-board");
  }
  for (const key of ["one", "mixed", "review", "board", "resume"])
    on("ct-" + key, () => open("ct-" + key));
  syncDensity();
  window.addEventListener("pagehide", () => {
    stopClock();
    quiet();
  });
  const key = "gx:training:" + document.documentElement.dataset.root;
  try {
    const s = JSON.parse(sessionStorage.getItem(key) || "null");
    sessionStorage.removeItem(key);
    if (
      s?.expires > Date.now() &&
      ["practice", "me", "daily", "study"].includes(s.from)
    ) {
      if (s.from === "study") {
        backToReport = true;
        void load().then(() => practiceFromStudy(s));
        return;
      }
      from = s.from;
      if (from === "daily" && s.mode !== "practice" && s.mode !== "review") {
        void load().then(() => dailyEntry(s.mode === "extend"));
        return;
      }
      if (from === "daily" && s.mode === "review") void openDue();
      else void open(s.mode === "review" ? "ct-review" : "ct-mixed");
      return;
    }
  } catch {}
  void load();
}
