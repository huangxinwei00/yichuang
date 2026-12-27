import type { Translate } from "./card-board-ui";
const defaults = {
  cardSfx: "off",
  cardHaptic: "off",
  cardVolume: "25",
  cardDensity: "auto",
  cardGoal: "8",
  cardTimer: "off",
};
type Key = keyof typeof defaults;
export function pref(key: Key) {
  try {
    return localStorage.getItem(key) ?? defaults[key];
  } catch {
    return defaults[key];
  }
}
export function setPref(key: Key, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}
export const goal = () =>
  [4, 8, 16].includes(+pref("cardGoal")) ? +pref("cardGoal") : 8;
let audio: AudioContext | undefined,
  playing: AudioBufferSourceNode | undefined,
  last = -Infinity;
export function quiet() {
  try {
    playing?.stop();
  } catch {}
  playing = undefined;
}
export async function signal(action: "flip" | "drop" | "submit" | "sample") {
  if (document.hidden) return;
  const now = performance.now();
  if (action === "drop" && now - last < 120) return;
  last = now;
  if (action !== "submit" && pref("cardHaptic") === "on")
    try {
      navigator.vibrate?.(action === "flip" ? 10 : 16);
    } catch {}
  if (pref("cardSfx") !== "on" || window.speechSynthesis?.speaking) return;
  try {
    quiet();
    audio ??= new AudioContext();
    const ctx = audio,
      len = action === "flip" ? 0.11 : 0.05;
    const data = ctx.createBuffer(
        1,
        Math.round(ctx.sampleRate * len),
        ctx.sampleRate,
      ),
      samples = data.getChannelData(0);
    let x = 0;
    for (let i = 0; i < samples.length; i++) {
      x = x * 0.74 + (Math.random() - 0.5) * 0.4;
      samples[i] = x * Math.pow(1 - i / samples.length, 3);
    }
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = data;
    gain.gain.value = Math.min(
      1,
      Math.max(0, Number(pref("cardVolume")) / 100),
    );
    source.connect(gain).connect(ctx.destination);
    playing = source;
    if (ctx.state === "suspended") await ctx.resume();
    if (playing === source && !document.hidden) source.start();
  } catch {
    const box = document.getElementById("cf-note");
    if (box)
      box.textContent =
        document.documentElement.lang === "zh-Hant"
          ? "音效無法播放"
          : "音效无法播放";
  }
}
export function syncDensity() {
  const v = pref("cardDensity");
  document.documentElement.dataset.density = ["compact", "wide"].includes(v)
    ? v
    : "auto";
}
export function settings(t: Translate, after: () => void) {
  let panel = document.getElementById("cf-panel") as HTMLDialogElement | null;
  if (panel?.open) return;
  const box = document.createElement("dialog");
  box.id = "cf-panel";
  box.className = "cg-panel";
  const option = (id: Key, label: string) =>
    '<label><input type="checkbox" id="' +
    id +
    '" ' +
    (pref(id) === "on" ? "checked" : "") +
    "/> " +
    label +
    "</label>";
  const select = (id: string, label: string, list: string) =>
    "<label>" +
    label +
    ' <select id="' +
    id +
    '">' +
    list
      .split(" ")
      .map((x) => "<option>" + x + "</option>")
      .join("") +
    "</select></label>";
  const get = (id: string) => box.querySelector<HTMLInputElement>("#" + id)!;
  function render() {
    box.innerHTML =
      "<h2>" +
      t("学习设置", "學習設定") +
      '</h2><div class="cg-row">' +
      option("cardSfx", t("操作音效", "操作音效")) +
      option("cardHaptic", t("短振", "短振")) +
      "</div><label>" +
      t("音效音量", "音效音量") +
      ' <input type="range" id="cardVolume" min="0" max="100" step="5"><output id="cf-vol"></output></label><div class="cg-row"><button id="cf-sample">' +
      t("试一试", "試一試") +
      '</button><button id="cf-mute">' +
      t("关闭声音与触觉", "關閉聲音與觸覺") +
      '</button></div><output id="cf-note" role="status"></output><hr><div class="cg-row">' +
      select(
        "cf-paper",
        t("纸色", "紙色"),
        t("宣纸 素白 青竹 墨蓝 跟随系统", "宣紙 素白 青竹 墨藍 跟隨系統"),
      ) +
      select(
        "cardDensity",
        t("布局", "佈局"),
        t("自动 紧凑 舒展", "自動 緊湊 舒展"),
      ) +
      '</div><label><input id="cf-less" type="checkbox"> ' +
      t("减少动画", "減少動畫") +
      '</label><hr><div class="cg-row">' +
      select("cardGoal", t("每日题量", "每日題量"), "4 8 16") +
      option("cardTimer", t("练习计时", "練習計時")) +
      "</div><p>" +
      t(
        "计时从下一轮生效。今日开练后，减少题量从明天生效。",
        "計時從下一輪生效。今日開練後，減少題量從明天生效。",
      ) +
      '</p><div class="cg-row"><button id="cf-reset">' +
      t("恢复设备默认值", "恢復裝置預設值") +
      '</button><button id="cf-close">' +
      t("完成", "完成") +
      "</button></div>";
    for (const k of ["cardSfx", "cardTimer", "cardHaptic"] as const)
      get(k).onchange = () => {
        quiet();
        setPref(k, get(k).checked ? "on" : "off");
      };
    if (!navigator.vibrate) {
      get("cardHaptic").disabled = true;
      get("cf-note").textContent = t(
        "当前设备不支持短振",
        "目前裝置不支援短振",
      );
    }
    const vol = get("cardVolume");
    vol.value = pref("cardVolume");
    get("cf-vol").textContent = vol.value + "%";
    vol.oninput = () => {
      setPref("cardVolume", vol.value);
      get("cf-vol").textContent = vol.value + "%";
    };
    get("cf-mute").onclick = () => {
      quiet();
      setPref("cardSfx", "off");
      setPref("cardHaptic", "off");
      render();
    };
    get("cf-sample").onclick = () => signal("sample");
    const selectPref = (
      id: string,
      values: string[],
      cur: string,
      save: (v: string) => void,
    ) => {
      const el = box.querySelector<HTMLSelectElement>("#" + id)!;
      el.selectedIndex = Math.max(0, values.indexOf(cur));
      el.onchange = () => save(values[el.selectedIndex]);
    };
    selectPref("cardGoal", ["4", "8", "16"], String(goal()), (v) =>
      setPref("cardGoal", v),
    );
    selectPref(
      "cardDensity",
      ["auto", "compact", "wide"],
      pref("cardDensity"),
      (v) => {
        setPref("cardDensity", v);
        syncDensity();
      },
    );
    let system = false;
    try {
      system = localStorage.themeMode === "system";
    } catch {}
    const doc = document.documentElement;
    selectPref(
      "cf-paper",
      ["light", "white", "green", "dark", "system"],
      system ? "system" : doc.dataset.theme || "light",
      (v) => window.dispatchEvent(new CustomEvent("gx:paper", { detail: v })),
    );
    get("cf-less").checked = doc.dataset.motion === "off";
    get("cf-less").onchange = () => {
      const motion = get("cf-less").checked ? "off" : "on";
      doc.dataset.motion = motion;
      try {
        localStorage.motion = motion;
      } catch {}
      window.dispatchEvent(new Event("gx:prefs"));
    };
    get("cf-reset").onclick = () => {
      quiet();
      for (const k of Object.keys(defaults) as Key[]) setPref(k, defaults[k]);
      syncDensity();
      render();
    };
    get("cf-close").onclick = () => box.close();
  }
  render();
  document.body.append(box);
  box.onclose = () => {
    quiet();
    box.remove();
    after();
  };
  box.showModal();
}
