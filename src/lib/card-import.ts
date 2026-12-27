import {
  active,
  merge,
  encode,
  same,
  type Cards,
  type Run,
} from "./card-records";
import { layoutsList } from "./card-practice";
import type { Layout } from "./card-types";
export async function preview(
  local: Cards,
  incoming: Cards,
  t: (a: string, b: string) => string,
) {
  const pick = new Map<Layout, boolean>(),
    dialog = document.createElement("dialog"),
    form = document.createElement("form");
  dialog.className = "panel";
  dialog.style.cssText =
    "max-width:min(94vw,640px);max-height:88vh;overflow:auto;margin:auto;color:var(--ink);background:var(--paper)";
  form.method = "dialog";
  form.textContent = t(
    "同一排法有两份进度。每盘只保留所选的一份。",
    "同一排法有兩份進度。每盤只保留所選的一份。",
  );
  const names = t("文王 方图 圆图 八宫", "文王 方圖 圓圖 八宮").split(" ");
  for (const [i, l] of layoutsList.entries()) {
    const a = active(local, l),
      b = active(incoming, l);
    if (
      !a ||
      !b ||
      same(a, b) ||
      local.runs.get(b.runId)?.done ||
      incoming.runs.get(a.runId)?.done
    )
      continue;
    const group = document.createElement("fieldset"),
      legend = document.createElement("legend");
    legend.textContent = names[i];
    group.append(legend);
    function option(r: Run, fromFile: boolean) {
      const label = document.createElement("label"),
        input = document.createElement("input");
      input.name = l;
      input.type = "radio";
      input.required = true;
      input.onchange = () => pick.set(l, fromFile);
      label.style.display = "block";
      label.append(
        input,
        (fromFile ? t("备份", "備份") : t("本机", "本機")) +
          " · " +
          r.board!.slots.filter(Boolean).length +
          "/64 · " +
          (r.difficulty === "challenge"
            ? t("挑战", "挑戰")
            : t("独立", "獨立")) +
          " · " +
          new Date(r.updated).toLocaleString(),
      );
      group.append(label);
    }
    option(a, false);
    option(b, true);
    form.append(group);
  }
  if (form.childElementCount) {
    const ok = document.createElement("button"),
      cancel = document.createElement("button");
    ok.className = cancel.className = "btn";
    ok.textContent = t("采用选择", "採用選擇");
    ok.value = "ok";
    cancel.textContent = "取消";
    cancel.formNoValidate = true;
    form.append(ok, cancel);
    dialog.append(form);
    document.body.append(dialog);
    await new Promise<void>((resolve) => {
      dialog.onclose = () => resolve();
      dialog.showModal();
    });
    dialog.remove();
    if (dialog.returnValue !== "ok") return;
  }
  return [...encode(merge(local, incoming, pick))];
}
