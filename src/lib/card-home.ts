import "../styles/card-growth.css";
import { goal, setPref, settings } from "./card-feedback";
import { localDay, taskKey } from "./card-progress";
import {
  abilities,
  due,
  firstAnswers,
  plan,
  sequence,
  dayAttempts,
  percent,
  skill,
  skills,
} from "./card-learning";
import {
  decode,
  draft,
  empty,
  type Cards,
  type Day,
  type Run,
} from "./card-records";
import { entries } from "idb-keyval";
import type { Translate } from "./card-board-ui";
export const titles = (t: Translate) =>
  t(
    "看图识卦 看名选卦 错卦 综卦 互卦 变卦 文王卦序 先天方图 先天圆图 京房八宫",
    "看圖識卦 看名選卦 錯卦 綜卦 互卦 變卦 文王卦序 先天方圖 先天圓圖 京房八宮",
  ).split(" ");
export const seals = (t: Translate) =>
  t(
    "初识卦牌 见象知名 触类旁通 四图归位 五轮巩固 七日研习",
    "初識卦牌 見象知名 觸類旁通 四圖歸位 五輪鞏固 七日研習",
  ).split(" ");
export function handoffTraining(
  from: string,
  mode: string,
  params: object = {},
) {
  try {
    sessionStorage.setItem(
      "gx:training:" + document.documentElement.dataset.root,
      JSON.stringify({ from, mode, ...params, expires: Date.now() + 60000 }),
    );
  } catch {}
  location.assign(document.documentElement.dataset.base + "cards/");
}
export function home(
  el: HTMLElement,
  s: Cards,
  t: Translate,
  temp: boolean,
  go: (d: Day, extend: boolean) => void,
  more: (review: boolean) => void,
  resume?: (r: Run) => void,
) {
  const today = localDay(),
    frozen = s.days.get(today),
    limit = goal(),
    d = frozen ?? plan(s, today, limit, () => 0.5),
    history = sequence(s);
  const completed = d.completed.length,
    done = d.tasks.length === completed,
    n = d.tasks.length,
    overdue = due(s, today).length;
  const extension = !!frozen && !done && limit > (frozen.goal ?? n);
  const count = (reason: string) =>
    d.reasons?.filter((r) => r === reason).length ?? 0;
  const names = titles(t),
    weak = d.reasons?.indexOf("weak") ?? -1;
  const w =
    weak < 0
      ? null
      : abilities(firstAnswers(history), today + 1).find(
          (v) => v.key === skill(d.tasks[weak]),
        );
  const subtitle = done
    ? t("今日清单已完成", "今日清單已完成")
    : !history.length
      ? t(
          "先认卦画和卦名，再试错、综、互、变。",
          "先認卦畫和卦名，再試錯、綜、互、變。",
        )
      : t("到期 ", "到期 ") +
        count("due") +
        t(" · 巩固 ", " · 鞏固 ") +
        count("weak") +
        t(" · 拓展 ", " · 拓展 ") +
        (n - count("due") - count("weak")) +
        (w
          ? " · " +
            names[skills.indexOf(w.key)] +
            t("近期独立答对 ", "近期獨立答對 ") +
            w.good +
            "/" +
            w.count
          : "");
  const results = dayAttempts(d, history),
    score = results.filter((a) => a.result === "independent").length;
  const drafts = [...s.runs.values()]
    .filter(draft)
    .sort((a, b) => b.updated - a.updated)
    .slice(0, 2);
  const text = done
    ? overdue
      ? t("继续复习", "繼續複習")
      : t("自愿加练", "自願加練")
    : temp
      ? t("临时练习", "臨時練習")
      : frozen
        ? t("继续第 ", "繼續第 ") + (completed + 1) + t(" 题", " 題")
        : history.length
          ? t("开始练习", "開始練習")
          : t("开始入门", "開始入門");
  const active = [...s.runs.values()].find(
    (r) => r.planDay === today && !r.done,
  );
  const pending = active?.questions[active.attempts.length];
  const selected =
    pending && active?.choice && !d.completed.includes(taskKey(pending.task));
  el.hidden = false;
  el.className = "cg-home";
  el.innerHTML =
    '<div class="cg-row"><strong>' +
    t("今日卦牌", "今日卦牌") +
    "　" +
    completed +
    " / " +
    n +
    '</strong><progress value="' +
    completed +
    '" max="' +
    Math.max(1, n) +
    '"></progress><button id="cg-prefs">' +
    t("学习设置", "學習設定") +
    '</button></div><div class="cg-row"><div class="cg-copy">' +
    subtitle +
    (selected ? t(" · 已选择，待提交", " · 已選擇，待提交") : "") +
    (temp ? t(" · 存储受限，未保存", " · 儲存受限，未儲存") : "") +
    ((d.goal ?? n) > n
      ? t(" · 可用题目不足，已缩短", " · 可用題目不足，已縮短")
      : "") +
    (completed
      ? " · " + t("独立正确率 ", "獨立正確率 ") + percent(score, completed)
      : "") +
    (overdue ? " · " + overdue + t(" 题待复习", " 題待複習") : "") +
    '</div><select aria-label="' +
    t("今日题量", "今日題量") +
    '" id="cg-goal">' +
    [4, 8, 16]
      .map(
        (x) =>
          '<option value="' +
          x +
          '" ' +
          (x === limit ? "selected" : "") +
          ">" +
          x +
          t(" 题", " 題") +
          "</option>",
      )
      .join("") +
    "</select>" +
    (extension
      ? '<button id="cg-add">' + t("追加至 ", "追加至 ") + limit + "</button>"
      : "") +
    '<button class="cg-main" id="cg-start">' +
    text +
    "</button></div>" +
    (resume && drafts.length
      ? '<div class="cg-row">' +
        drafts
          .map(
            (x, i) =>
              '<button id="cg-draft' +
              i +
              '">' +
              t("续练 ", "續練 ") +
              names[skills.indexOf(x.layout!)] +
              " · " +
              x.board!.slots.filter(Boolean).length +
              "/64</button>",
          )
          .join("") +
        "</div>"
      : "");
  const draw = () => home(el, s, t, temp, go, more, resume);
  el.querySelector<HTMLSelectElement>("#cg-goal")!.onchange = (ev) => {
    setPref("cardGoal", (ev.target as HTMLSelectElement).value);
    draw();
  };
  el.querySelector<HTMLButtonElement>("#cg-start")!.onclick = () =>
    done ? more(overdue > 0) : go(d, false);
  el.querySelector<HTMLButtonElement>("#cg-prefs")!.onclick = () =>
    settings(t, draw);
  if (extension)
    el.querySelector<HTMLButtonElement>("#cg-add")!.onclick = () =>
      go(plan(s, today, limit, Math.random, d), true);
  if (resume)
    drafts.forEach(
      (x, i) =>
        (el.querySelector<HTMLButtonElement>("#cg-draft" + i)!.onclick = () =>
          resume(x)),
    );
}
export async function portal(t: Translate) {
  const daily = document.getElementById("cg-daily");
  if (daily) {
    let s = empty(),
      temp = false;
    try {
      s = decode(await entries<string, unknown>());
    } catch {
      temp = true;
    }
    home(
      daily,
      s,
      t,
      temp,
      (_, extend) => handoffTraining("daily", extend ? "extend" : "daily"),
      (review) => handoffTraining("daily", review ? "review" : "practice"),
    );
  } else {
    try {
      if (
        sessionStorage.getItem(
          "gx:reportReturn:" + document.documentElement.dataset.root,
        )
      )
        await (await import("./card-study")).showStudy(t);
    } catch {}
  }
}
