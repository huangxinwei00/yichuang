import { diagram, najia, plum } from "./na";
import type { Context, Book } from "./tools";
export function motion(ctx: Context, step: () => void, signal: AbortSignal) {
  const { $, t, click } = ctx;
  const el = document.createElement("button");
  el.type = "button";
  el.id = "shake";
  el.className = "btn";
  el.textContent = t("摇一摇", "搖一搖");
  $("once").after(el);
  click("shake", async () => {
    try {
      if (!window.DeviceMotionEvent) throw Error();
      const permission = (
        DeviceMotionEvent as unknown as {
          requestPermission?: () => Promise<string>;
        }
      ).requestPermission;
      if (
        permission &&
        (await permission.call(DeviceMotionEvent)) !== "granted"
      )
        throw Error();
      let last = 0,
        seen = false;
      el.disabled = true;
      el.textContent = t("已开启摇动", "已開啟搖動");
      window.addEventListener(
        "devicemotion",
        (e) => {
          const a = e.accelerationIncludingGravity;
          if (!a || a.x == null) return;
          seen = true;
          if (
            Math.hypot(a.x, a.y || 0, a.z || 0) > 19 &&
            Date.now() - last > 1200
          ) {
            last = Date.now();
            step();
          }
        },
        { signal },
      );
      setTimeout(() => {
        if (!seen && !signal.aborted)
          el.textContent = t(
            "未检测到传感器，请点击投钱",
            "未偵測到感測器，請點擊投錢",
          );
      }, 2500);
    } catch {
      el.textContent = t("摇动不可用，请点击投钱", "搖動不可用，請點擊投錢");
      el.disabled = true;
    }
  });
}
export async function interpret(
  ctx: Context,
  book: Book[],
  g: Book,
  target: Book,
  move: number[],
  method: number,
  datetime: string,
  node: HTMLElement,
) {
  const { base, t } = ctx;
  const parts = [
    g.b.slice(1, 4) + g.b.slice(2, 5),
    g.b.replace(/[01]/g, (c) => (c === "0" ? "1" : "0")),
    [...g.b].reverse().join(""),
  ].map((b) => book.find((x) => x.b === b)!);
  const graph = document.createElement("div");
  graph.className = "pairedGua";
  graph.innerHTML =
    diagram(g.b, move) + "<span>→</span>" + diagram(target.b, move);
  node.prepend(graph);
  const panel = document.createElement("section");
  node.append(panel);
  const share = document.createElement("button");
  share.className = "btn";
  share.textContent = t("分享卦象", "分享卦象");
  node.append(share);
  share.onclick = async () =>
    (await import("./extras")).shareCard(
      g.name + " → " + target.name,
      g.image,
      ctx.root + "images/" + String(g.id).padStart(2, "0") + ".webp",
    );
  panel.innerHTML =
    "<p>" +
    parts
      .map(
        (x, i) =>
          '<a class="link" href="' +
          base +
          x.url +
          '">' +
          ["互", "错", "综"].map((n, k) => t(n, ["互", "錯", "綜"][k]))[i] +
          " · " +
          x.name +
          "</a>",
      )
      .join("　") +
    "</p>";
  if ((method === 2 || method === 3) && move.length === 1) {
    const p = plum(g.b, move[0]);
    panel.innerHTML +=
      "<h3>" +
      t("梅花易数 · 体用", "梅花易數 · 體用") +
      "</h3><p>" +
      t("动爻所在经卦为用，另一卦为体。", "動爻所在經卦為用，另一卦為體。") +
      t("体", "體") +
      " · " +
      (ctx.hant ? p.body.replace("离", "離").replace("兑", "兌") : p.body) +
      "　" +
      t("用", "用") +
      " · " +
      (ctx.hant ? p.use.replace("离", "離").replace("兑", "兌") : p.use) +
      "　" +
      (ctx.hant ? p.relation.replaceAll("体", "體") : p.relation) +
      "</p>";
  }
  const details = document.createElement("details");
  panel.append(details);
  details.innerHTML =
    "<summary>" +
    t("六爻纳甲 · 展开排盘", "六爻納甲 · 展開排盤") +
    "</summary><p>" +
    t(
      "按本卦与所选公历日排六神，采用本地零时换日。独立于梅花与变占。",
      "按本卦與所選公曆日排六神，採用本地零時換日。獨立於梅花與變占。",
    ) +
    '</p><input aria-label="' +
    t("日期", "日期") +
    '" type="date"><div class="scroll"></div>';
  const day = details.querySelector("input")!,
    out = details.querySelector("div")!;
  day.value = datetime.slice(0, 10);
  const draw = async () => {
    const { Solar } = await import("lunar-javascript");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day.value)) return;
    const [y, mo, da] = day.value.split("-").map(Number);
    const chart = najia(
      g.b,
      Solar.fromDate(new Date(y, mo - 1, da, 12))
        .getLunar()
        .getDayGanIndex(),
    );
    const text =
      "<p>" +
      chart.name +
      chart.e +
      " · " +
      chart.order +
      " · " +
      chart.stem +
      "日</p><table><thead><tr>" +
      ["爻位", "世应", "纳甲", "五行", "六亲", "六神"]
        .map((x) => "<th>" + x + "</th>")
        .join("") +
      "</tr></thead><tbody>" +
      [...chart.rows]
        .reverse()
        .map(
          (x) =>
            "<tr>" +
            Object.values(x)
              .map((v) => "<td>" + v + "</td>")
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table>";
    out.innerHTML = ctx.hant
      ? text.replace(
          /[宫归游应纳亲龙孙财陈兑离]/g,
          (c) =>
            "宮歸遊應納親龍孫財陳兌離"["宫归游应纳亲龙孙财陈兑离".indexOf(c)],
        )
      : text;
  };
  details.ontoggle = () => {
    if (details.open) void draw();
  };
  day.onchange = draw;
}
