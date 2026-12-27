import { signal } from "./card-feedback";
import { move, undo, type Board } from "./card-board";
import type { Run } from "./card-records";
export type Translate = (a: string, b: string) => string;
type Options = {
  r: Run;
  order: readonly number[];
  t: Translate;
  coordinate: (i: number) => string;
  mark: (id: number, blind: boolean) => string;
  compare: boolean;
  save: (b: Board, focus?: string) => void;
  submit: () => void;
  reset: () => void;
};
export function boardUI() {
  let selected = -1,
    history: Board[] = [],
    candidate = 0,
    slot = 0,
    all = false;
  let cancelDrag = () => {};
  function reset() {
    cancelDrag();
    selected = -1;
    history = [];
    candidate = slot = 0;
    all = false;
  }
  function render(
    root: HTMLElement,
    {
      r,
      order,
      t,
      coordinate,
      mark,
      compare,
      save,
      submit,
      reset: restart,
    }: Options,
  ) {
    cancelDrag();
    const b = r.board!;
    if (!all && Math.floor(slot / 8) !== b.page) slot = b.page * 8;
    const n = b.slots.length,
      blind = r.difficulty === "challenge" && !compare && !r.done;
    const data = [...b.slots, ...b.pool];
    const get = (s: string) => root.querySelector<HTMLElement>(s)!;
    const page = (pool: boolean) => (pool ? candidate : b.page);
    const count = b.slots.filter(Boolean).length;
    const ref = (i: number) => compare || b.hints[i] || r.done;
    function section(pool: boolean) {
      const start = all ? 0 : page(pool) * 8,
        end = all ? n : start + 8;
      const text = pool ? t("候选牌", "候選牌") : t("目标位", "目標位");
      return (
        '<div><div class="ct-row"><strong>' +
        text +
        "</strong>" +
        (n > 8 && !all
          ? '<select aria-label="' +
            text +
            '" id="' +
            (pool ? "cp" : "sp") +
            '">' +
            Array.from(
              { length: 8 },
              (_, i) =>
                '<option value="' +
                i +
                '" ' +
                (page(pool) === i ? "selected" : "") +
                ">" +
                (i * 8 + 1) +
                "–" +
                (i * 8 + 8) +
                "</option>",
            ).join("") +
            "</select>"
          : "") +
        '</div><div class="ct-grid">' +
        data
          .slice((pool ? n : 0) + start, (pool ? n : 0) + end)
          .map((id, j) => {
            const i = start + j,
              p = i + (pool ? n : 0);
            const label = pool
              ? ""
              : b.start + i + 1 + " · " + coordinate(b.start + i);
            return (
              '<button data-pos="' +
              p +
              '" aria-pressed="' +
              (selected === p) +
              '" tabindex="' +
              (i === (pool ? Math.max(start, candidate * 8) : slot) && i < end
                ? 0
                : i === start && (pool || slot < start || slot >= end)
                  ? 0
                  : -1) +
              '">' +
              (pool ? "" : "<small>" + label + "</small>") +
              (id ? mark(id, blind) : pool ? "·" : "＋") +
              (!pool && ref(i)
                ? "<small>" +
                  t("应放", "應放") +
                  " " +
                  mark(order[b.start + i], false) +
                  "</small>"
                : "") +
              "</button>"
            );
          })
          .join("") +
        "</div></div>"
      );
    }
    root.innerHTML =
      '<div class="ct-row"><strong role="status">' +
      t("已放", "已放") +
      " " +
      count +
      "/" +
      n +
      "</strong>" +
      (n === 64
        ? '<button id="all">' +
          (all ? t("分区", "分區") : t("全览", "全覽")) +
          "</button>"
        : "") +
      '<button id="undo" ' +
      (!history.length ? "disabled" : "") +
      ">" +
      t("撤销", "撤銷") +
      '</button><button id="take" ' +
      (selected < 0 || selected >= n ? "disabled" : "") +
      ">取回</button>" +
      (!blind && !compare && !r.done
        ? '<button id="hint">' +
          t("提示第", "提示第") +
          (b.start + slot + 1) +
          "位</button>"
        : "") +
      (!blind && !compare && !r.done && count
        ? '<button id="checkPlaced">' + t("核对已放", "核對已放") + "</button>"
        : "") +
      (!r.done
        ? '<button id="restart">' + t("重开", "重開") + "</button>"
        : "") +
      "</div><p>" +
      t(
        "先选牌，再选位置。方向键移动，Esc 取消。",
        "先選牌，再選位置。方向鍵移動，Esc 取消。",
      ) +
      "</p>" +
      section(false) +
      '<div class="ct-row">' +
      (selected >= 0
        ? '<button id="handle">' +
          t("拖动所选牌", "拖動所選牌") +
          " " +
          mark(data[selected], blind) +
          "</button>"
        : "") +
      "</div>" +
      section(true) +
      (r.done
        ? ""
        : '<button class="ct-primary" id="grade" ' +
          (count !== n ? "disabled" : "") +
          ">" +
          t("交卷", "交卷") +
          "</button>");
    const pos = (p: number) => '[data-pos="' + p + '"]';
    function drop(from: number, to: number) {
      const next = move(b, from, to);
      if (next === b) return;
      if (to < n) void signal("drop");
      history.push(b);
      selected = -1;
      if (to < n) slot = to;
      save(next, pos(to));
    }
    function pick(i: number) {
      if (selected === i) {
        selected = -1;
        save(b, pos(i));
        return;
      }
      if (i < n && selected !== -1) {
        drop(selected, i);
        return;
      }
      if (i < n) slot = i;
      selected = data[i] ? i : -1;
      save(b, pos(i >= n ? slot : i));
    }
    const on = (s: string, f: () => void) => {
      const el = get("#" + s);
      if (el) el.onclick = f;
    };
    on("take", () => drop(selected, n + b.pool.indexOf(0)));
    on("undo", () => {
      selected = -1;
      if (history.length) save(undo(b, history.pop()!), "#undo");
    });
    on("all", () => {
      all = !all;
      save(b, "#all");
    });
    on("hint", () => {
      const hints = [...b.hints];
      hints[slot] = true;
      save({ ...b, hints }, pos(slot));
    });
    on("checkPlaced", () => {
      if (
        confirm(
          t(
            "已放位置都将记为受助，继续核对？",
            "已放位置都將記為受助，繼續核對？",
          ),
        )
      )
        save(
          { ...b, hints: b.hints.map((h, i) => h || !!b.slots[i]) },
          "#checkPlaced",
        );
    });
    on("grade", submit);
    on("restart", restart);
    if (n === 64 && !all) {
      get("#sp").onchange = () => {
        const page = Number((get("#sp") as HTMLSelectElement).value);
        slot = page * 8;
        save({ ...b, page }, "#sp");
      };
      get("#cp").onchange = () => {
        candidate = Number((get("#cp") as HTMLSelectElement).value);
        save(b, "#cp");
      };
    }
    root.onkeydown = (ev) => {
      const el = (ev.target as HTMLElement).closest<HTMLElement>("[data-pos]");
      if (ev.key === "Escape" && selected >= 0) {
        ev.preventDefault();
        ev.stopPropagation();
        const p = selected;
        selected = -1;
        save(b, pos(p));
        return;
      }
      if (!el) return;
      const cols = getComputedStyle(get(".ct-grid")).gridTemplateColumns.split(
        " ",
      ).length;
      const direction: Record<string, number> = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowUp: -cols,
        ArrowDown: cols,
      };
      const delta = direction[ev.key];
      if (!delta) return;
      ev.preventDefault();
      const i = Number(el.dataset.pos),
        next = (i + delta + n) % n;
      if (i < n) slot = next;
      else candidate = Math.floor(next / 8);
      const selector = pos(next + (i >= n ? n : 0));
      if (get(selector)) {
        get(selector).focus();
        if (i < n && get("#hint"))
          get("#hint").textContent =
            t("提示第", "提示第") + (b.start + slot + 1) + "位";
      } else save(i < n ? { ...b, page: Math.floor(next / 8) } : b, selector);
    };
    let ignore = false;
    for (const el of root.querySelectorAll<HTMLElement>("[data-pos]"))
      el.onclick = () => {
        if (!ignore) pick(Number(el.dataset.pos));
      };
    root.onpointerdown = (ev) => {
      if (!ev.isPrimary || ev.button !== 0) {
        cancelDrag();
        return;
      }
      const el = (ev.target as HTMLElement).closest<HTMLElement>(
        "[data-pos],#handle",
      );
      if (!el || (ev.pointerType === "touch" && el.id !== "handle")) return;
      const i = el.id === "handle" ? selected : Number(el.dataset.pos);
      if (!data[i]) return;
      const ghost = document.createElement("div");
      ghost.className = "ct-ghost";
      ghost.innerHTML = mark(data[i], blind);
      let target: HTMLElement | null = null;
      const hit = (e: PointerEvent) =>
        document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest<HTMLElement>("[data-pos]") ?? null;
      function movePointer(e: PointerEvent) {
        if (e.pointerId !== ev.pointerId) return;
        if (
          !ghost.isConnected &&
          Math.hypot(e.clientX - ev.clientX, e.clientY - ev.clientY) < 6
        )
          return;
        if (!ghost.isConnected) {
          el!.setPointerCapture(ev.pointerId);
          root.append(ghost);
        }
        ghost.style.left = e.clientX + "px";
        ghost.style.top = e.clientY + "px";
        target?.classList.remove("ct-over");
        target = hit(e);
        ghost.innerHTML = mark(data[i], blind);
        if (target && Number(target.dataset.pos) < n) {
          target.classList.add("ct-over");
          ghost.append(
            !data[Number(target.dataset.pos)]
              ? t("放入", "放入")
              : i < n
                ? t("交换", "交換")
                : t("替换", "替換"),
          );
        }
      }
      function finish(e: PointerEvent) {
        if (e.pointerId !== ev.pointerId) return;
        const to = hit(e);
        const dragged = ghost.isConnected;
        cancelDrag();
        if (dragged && to && e.type === "pointerup")
          drop(i, Number(to.dataset.pos));
      }
      function second(e: PointerEvent) {
        if (e.pointerId !== ev.pointerId) cancelDrag();
      }
      cancelDrag = () => {
        if (el?.hasPointerCapture(ev.pointerId))
          el.releasePointerCapture(ev.pointerId);
        if (ghost.isConnected) {
          ignore = true;
          setTimeout(() => (ignore = false), 100);
        }
        target?.classList.remove("ct-over");
        ghost.remove();
        window.removeEventListener("pointerdown", second, true);
        window.removeEventListener("pointermove", movePointer);
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("pointercancel", finish);
        window.removeEventListener("resize", cancelDrag);
        window.removeEventListener("blur", cancelDrag);
        cancelDrag = () => {};
      };
      window.addEventListener("pointerdown", second, true);
      window.addEventListener("pointermove", movePointer);
      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", finish);
      window.addEventListener("resize", cancelDrag);
      window.addEventListener("blur", cancelDrag);
    };
  }
  return { reset, render, stop: () => cancelDrag() };
}
