import { derive } from "./card-core";
import type { Relation } from "./card-types";

export function demo(
  get: (id: string) => HTMLElement,
  t: (cn: string, tw: string) => string,
  deck: Map<number, { binary: string; title: string }>,
  lookup: (b: string) => number,
  adopt: (id: number) => void,
) {
  let id = 1,
    kind: Relation = "opposite",
    step = 0,
    mask = "000000",
    timer = 0,
    flipped = false;
  const guess = get("guess") as HTMLInputElement,
    answer = get("answer") as HTMLSelectElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = () =>
    motion.matches || document.documentElement.dataset.motion === "off";
  const ops = Array.from(get("actions").querySelectorAll("button"));
  const labels = ["初", "二", "三", "四", "五", "上"];
  const stop = () => {
    clearTimeout(timer);
    timer = 0;
    get("result")
      .getAnimations({ subtree: true })
      .forEach((a) => a.cancel());
  };
  const max = () =>
    kind === "reverse"
      ? 1
      : kind === "change"
        ? Math.max(1, mask.split("1").length - 1)
        : 2;
  function line(v: string, i: number, active: boolean, button = false) {
    const el = document.createElement(button ? "button" : "div");
    el.className = "hc-line" + (active ? " hc-highlight" : "");
    el.dataset.bit = v;
    el.setAttribute(
      "aria-label",
      labels[i] +
        "爻 " +
        (v === "1" ? t("阳", "陽") : v === "0" ? t("阴", "陰") : "？"),
    );
    el.textContent = labels[i];
    el.append(document.createElement("span"));
    if (button) {
      el.setAttribute("aria-pressed", String(active));
      el.onclick = () => {
        stop();
        mask =
          mask.slice(0, i) + (mask[i] === "1" ? "0" : "1") + mask.slice(i + 1);
        resetGuess();
        step = guess.checked ? 0 : max();
        render();

        (get("lines").children[5 - i] as HTMLElement).focus({
          preventScroll: true,
        });
      };
    } else el.setAttribute("role", "img");
    return el;
  }
  function resetGuess() {
    answer.selectedIndex = 0;
    get("verdict").textContent = "";
    flipped = false;
  }
  function render(animate = false) {
    const c = deck.get(id)!,
      { result, from } = derive(c.binary, kind, mask),
      target = deck.get(lookup(result))!;
    const last = step === max(),
      hidden = guess.checked && !flipped,
      changing = kind === "change";
    const moving = Array.from(mask, (v, i) => (v === "1" ? i : -1)).filter(
      (i) => i >= 0,
    );
    const details = {
      opposite: [
        t("六爻阴阳逐一互换。", "六爻陰陽逐一互換。"),
        t("先反转下三爻。", "先反轉下三爻。"),
        t("再反转上三爻，得错卦。", "再反轉上三爻，得錯卦。"),
      ],
      reverse: [
        t("将六爻上下倒置。", "將六爻上下倒置。"),
        t("初与上、二与五、三与四互换。", "初與上、二與五、三與四互換。") +
          (result === c.binary
            ? t("此卦倒置仍是本卦。", "此卦倒置仍是本卦。")
            : ""),
      ],
      inner: [
        t("取中间四爻，重组三画。", "取中間四爻，重組三畫。"),
        t("取二、三、四爻作下卦。", "取二、三、四爻作下卦。"),
        t(
          "取三、四、五爻作上卦。三、四爻各取两次。",
          "取三、四、五爻作上卦。三、四爻各取兩次。",
        ),
      ],
      change: [],
    };
    const msg = changing
      ? moving.length
        ? t("点击左侧爻位切换动爻。已选", "點擊左側爻位切換動爻。已選") +
          moving.map((i) => labels[i]).join("、") +
          "爻。" +
          (step ? t("已变", "已變") + step + " / " + moving.length : "")
        : t(
            "未选动爻，仍为本卦。点本卦的爻位试一试。",
            "未選動爻，仍為本卦。點本卦的爻位試一試。",
          )
      : details[kind][step];
    ops.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.op === kind)),
    );
    get("origin").textContent = c.title;
    get("target").textContent = last && !hidden ? target.title : "？";
    get("explain").textContent = msg;
    get("guesses").hidden = !hidden;
    get("controls").hidden = hidden;
    get("before").toggleAttribute("disabled", !step);
    get("step").toggleAttribute("disabled", last);
    get("use").toggleAttribute("disabled", !last || hidden);
    const src = get("lines"),
      out = get("result");
    src.replaceChildren();
    out.replaceChildren();
    for (let i = 5; i >= 0; i--) {
      const relevant = changing
        ? mask[i] === "1"
        : step > 0 &&
          (kind === "reverse" ||
            from.slice((step - 1) * 3, step * 3).includes(i + 1));
      src.append(line(c.binary[i], i, relevant, changing));
      if (hidden) continue;
      const changed = changing
        ? moving.slice(0, step).includes(i)
        : kind === "reverse"
          ? last
          : i < step * 3;
      const v = changed ? result[i] : kind === "inner" ? "?" : c.binary[i];
      const row = line(
        v,
        i,
        changed &&
          (changing
            ? moving[step - 1] === i
            : kind === "reverse" || i >= 3 * (step - 1)),
      );
      out.append(row);
      if (
        animate &&
        !reduced() &&
        row.classList.contains("hc-highlight") &&
        kind !== "reverse"
      ) {
        const offset = (i + 1 - from[i]) * 30;
        row.animate(
          kind === "inner"
            ? [
                {
                  transform: "translate(-80px," + offset + "px)",
                  opacity: 0.2,
                },
                { transform: "none", opacity: 1 },
              ]
            : [{ transform: "scaleX(.35)" }, { transform: "none" }],
          { duration: 380 },
        );
      }
    }
    if (animate && kind === "reverse" && !reduced() && last)
      out.querySelectorAll("span").forEach((bar, i) => {
        bar.style.transformOrigin = "50% " + (90 - i * 30) + "px";
        bar.animate(
          [{ transform: "rotate(-180deg)" }, { transform: "rotate(0deg)" }],
          { duration: 540 },
        );
      });
    get("announce").textContent =
      c.title + " · " + msg + (last && !hidden ? target.title : "");
  }
  function go(n: number) {
    stop();
    step = n;
    render(true);
  }
  function play() {
    stop();
    step = 0;
    if (reduced()) {
      step = max();
      render();
      return;
    }
    render();
    const advance = () => {
      timer = 0;
      step++;
      render(true);
      if (step < max()) timer = window.setTimeout(advance, 820);
    };
    timer = window.setTimeout(advance, 360);
  }
  answer.add(new Option(t("选择卦名", "選擇卦名"), ""));
  for (const [n, c] of deck)
    answer.add(new Option(n + " " + c.title, String(n)));
  get("show").onclick = () => {
    if (!answer.value) {
      answer.focus();
      return;
    }
    flipped = true;
    step = max();
    const correct = lookup(derive(deck.get(id)!.binary, kind, mask).result);
    get("verdict").textContent =
      Number(answer.value) === correct
        ? t("猜对了", "猜對了")
        : t("你选了", "你選了") + deck.get(Number(answer.value))!.title;
    render();
    get("play").focus();
  };
  function reset() {
    stop();
    step = 0;
    resetGuess();
    render();
  }
  guess.onchange = reset;
  ops.forEach(
    (b) =>
      (b.onclick = () => {
        kind = b.dataset.op as Relation;
        reset();
        if (!guess.checked && kind !== "change") play();
      }),
  );
  get("rewind").onclick = () => {
    mask = "000000";
    reset();
  };
  get("before").onclick = () => go(Math.max(0, step - 1));
  get("step").onclick = () => go(Math.min(max(), step + 1));
  get("end").onclick = () => go(max());
  get("play").onclick = play;
  get("use").onclick = () =>
    adopt(lookup(derive(deck.get(id)!.binary, kind, mask).result));
  function finish() {
    if (timer && reduced()) {
      stop();
      step = max();
      render();
    } else if (reduced()) stop();
  }
  motion.addEventListener("change", finish);
  window.addEventListener("gx:prefs", finish);
  document.addEventListener("gx:train", stop);
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  return (n: number) => {
    id = n;
    mask = "000000";
    reset();
  };
}
