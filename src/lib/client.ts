import { get, set, del, entries, clear, setMany } from "idb-keyval";
const doc = document.documentElement,
  base = doc.dataset.base!,
  root = doc.dataset.root!,
  route = doc.dataset.route!,
  hant = doc.lang === "zh-Hant";
const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const all = (q: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(q));
const click = (id: string, fn: () => unknown) =>
  $(id)?.addEventListener("click", fn);
const choose = (id: string, fn: (v: string) => void) =>
  $(id)?.addEventListener("input", (e) =>
    fn((e.target as HTMLInputElement).value),
  );
const day = Math.floor(
  (Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000,
);
const t = (a: string, b: string) => (hant ? b : a);
click("menu", () => {
  $("menu").setAttribute(
    "aria-expanded",
    String(document.querySelector("nav")!.classList.toggle("open")),
  );
});
click("theme", () => {
  localStorage.theme = doc.dataset.theme =
    doc.dataset.theme === "dark" ? "light" : "dark";
});
const onReady = (fn: () => void) =>
  document.readyState === "complete"
    ? fn()
    : addEventListener("load", fn, { once: true });
$("language").addEventListener("click", () => {
  const el = $<HTMLAnchorElement>("language");
  const u = new URL(el.href);
  u.search = location.search;
  u.hash = location.hash;
  el.href = u.href;
  sessionStorage.position = String(scrollY);
});
if (sessionStorage.position) {
  const pos = +sessionStorage.position;
  delete sessionStorage.position;
  onReady(() => scrollTo(0, pos));
}
document.addEventListener("click", (e) => {
  all(".drop").forEach((d) => {
    if (!d.contains(e.target as Node)) d.removeAttribute("open");
  });
});
document.addEventListener("focusin", (e) => {
  all(".drop[open]").forEach((d) => {
    if (!d.contains(e.target as Node)) d.removeAttribute("open");
  });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    all(".drop").forEach((d) => d.removeAttribute("open"));
    document.querySelector("nav")!.classList.remove("open");
    $("menu")?.setAttribute("aria-expanded", "false");
  }
});
all("#daily a").forEach((a, i) => (a.hidden = i !== day % 64));
if ($("start") && localStorage.last?.match(/^gua\/[0-9]{2}-[a-z]+\/$/)) {
  const start = $<HTMLAnchorElement>("start");
  start.href = base + localStorage.last;
  if (start.firstChild?.nodeType === Node.TEXT_NODE)
    start.firstChild.textContent = t("继续学习 ", "繼續學習 ");
  else start.prepend(t("继续学习 ", "繼續學習 "));
}
const size = (v: number) => {
  localStorage.size = String(Math.min(34, Math.max(16, v)));
  doc.style.setProperty("--size", localStorage.size + "px");
};
size(+localStorage.size || 19);
click("larger", () => size(+localStorage.size + 2));
click("smaller", () => size(+localStorage.size - 2));
for (const p of ["bodyfont", "width", "leading"])
  if (localStorage[p]) doc.style.setProperty("--" + p, localStorage[p]);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register(root + "sw.js").catch(() => {});
click("share", () => import("./extras").then((m) => m.shareCard()));
const reader = $("reader");
if (reader) {
  const id = reader.dataset.id!,
    mode = $<HTMLSelectElement>("mode");
  localStorage.last = route;
  set("read:" + id, day);
  mode.value = localStorage.mode || mode.options[0].value;
  if (!mode.value) mode.value = mode.options[0].value;
  reader.dataset.mode = mode.value;
  choose("mode", (v) => {
    localStorage.mode = reader.dataset.mode = v;
  });
  all("[data-depth]").forEach(
    (el) =>
      (el.onclick = () => {
        reader.dataset.depth = el.dataset.depth;
        all("[data-depth]").forEach((x) =>
          x.setAttribute("aria-pressed", String(el === x)),
        );
      }),
  );
  all("[data-answer]").forEach(
    (el) =>
      (el.onclick = () => {
        const ok = el.dataset.answer === "true";
        document.querySelector(".quiz output")!.textContent = ok
          ? t("答对了！", "答對了！")
          : t("再读一次爻辞，试试看。", "再讀一次爻辭，試試看。");
        if (ok) del("wrong:" + id);
        else set("wrong:" + id, day);
      }),
  );
  const note = $<HTMLTextAreaElement>("note");
  get("note:" + id).then((v) => (note.value = v || ""));
  click("write", async () => {
    await set("note:" + id, note.value);
    $("saved").textContent = "✓ " + t("已保存", "已儲存");
  });
  function label(v: boolean) {
    $("save").textContent = v ? "✓ " + t("已收藏", "已收藏") : "收藏";
    $("save").setAttribute("aria-pressed", String(!!v));
  }
  get("fav:" + id).then(label);
  click("save", async () => {
    const k = "fav:" + id,
      v = !(await get(k));
    if (v) await set(k, true);
    else await del(k);
    label(v);
  });
  let prev = scrollY;
  addEventListener(
    "scroll",
    () => {
      document.body.classList.toggle(
        "immersive",
        scrollY > prev && scrollY > 180,
      );
      prev = scrollY;
      localStorage["position:" + id] = scrollY;
    },
    { passive: true },
  );
  if (
    !location.hash &&
    !performance
      .getEntriesByType("navigation")
      .some((n) => (n as PerformanceNavigationTiming).type === "back_forward")
  ) {
    const pos = +localStorage["position:" + id];
    if (pos) onReady(() => scrollTo(0, pos));
  }
  click("speech", () =>
    speak(
      all(".line p")
        .filter((x) => x.offsetWidth)
        .map((x) => x.innerText)
        .join("\n"),
    ),
  );
}
function speak(text: string) {
  if (!("speechSynthesis" in window))
    return alert(t("浏览器暂不支持朗读", "瀏覽器暫不支援朗讀"));
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    return;
  }
  const voices = speechSynthesis.getVoices();
  if (voices.length && !voices.some((v) => /^(zh|cmn|yue)/i.test(v.lang)))
    return alert(t("设备没有中文语音", "裝置沒有中文語音"));
  text
    .split(/[。\n]/)
    .filter(Boolean)
    .forEach((p) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = hant ? "zh-TW" : "zh-CN";
      speechSynthesis.speak(u);
    });
}
addEventListener("pagehide", () => window.speechSynthesis?.cancel());
if ($("filter")) {
  const catalog = $("catalog"),
    list = all("[data-find]");
  const layout = (v: string) => {
    catalog.dataset.layout = v;
    all("[data-view]").forEach((x) =>
      x.setAttribute("aria-pressed", String(x.dataset.view === v)),
    );
    document.querySelector<HTMLElement>(".wheelTools")!.hidden = v !== "2";
    $("hint").textContent =
      v === "1"
        ? t(
            "行看上卦，列看下卦。顺序为乾兑离震巽坎艮坤。",
            "行看上卦，列看下卦。順序為乾兌離震巽坎艮坤。",
          )
        : v === "3"
          ? t("展示已有主题插画的八卦。", "展示已有主題插畫的八卦。")
          : "";
    list.forEach((x, i) => (x.hidden = v === "3" && i >= 8));
  };
  all("[data-view]").forEach(
    (el) =>
      (el.onclick = () => {
        $<HTMLInputElement>("filter").value = "";
        $("count").textContent = "";
        layout(el.dataset.view!);
      }),
  );
  choose("filter", (v) => {
    if ($("hint") && document.querySelector(".wheelTools")) layout("0");
    const q = v.toLowerCase().trim();
    list.forEach(
      (el) => (el.hidden = !el.dataset.find!.toLowerCase().includes(q)),
    );
    $("count").textContent =
      list.filter((x) => !x.hidden).length + " " + t("条结果", "條結果");
  });
  choose("angle", (v) => catalog.style.setProperty("--angle", v + "deg"));
  choose("zoom", (v) =>
    catalog.style.setProperty("--diameter", Number(v) * 8 + "px"),
  );
}
all("[data-word]").forEach(
  (x) =>
    (x.onclick = async () => {
      await set("word:" + x.dataset.word, day);
      x.textContent = "✓";
    }),
);
if ($("interactive"))
  import("./tools").then((m) =>
    m.start({
      $,
      all,
      click,
      choose,
      t,
      day,
      hant,
      base,
      root,
      speak,
      get,
      set,
      del,
      entries,
      clear,
      setMany,
    }),
  );
