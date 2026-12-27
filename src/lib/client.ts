import { get, set, del, entries, clear, setMany } from "idb-keyval";
// Only transient preferences when Web Storage access is denied.
function storage(name: "localStorage" | "sessionStorage") {
  try {
    return window[name];
  } catch {
    return Object.create(null) as Storage;
  }
}
const localStorage = storage("localStorage"),
  sessionStorage = storage("sessionStorage");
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
// Request the extended classical character set only on reading pages.
if ($("reader") || $("wingText") || localStorage.bodyfont === "Kai") {
  const extended = new FontFace("KaiText", `url("${root}fonts/book.woff2")`, {
    display: "swap",
  });
  document.fonts.add(extended);
  doc.style.setProperty("--serif", "Kai, KaiText, STKaiti, KaiTi, serif");
}
click("menu", () => {
  $("menu").setAttribute(
    "aria-expanded",
    String(document.querySelector("nav")!.classList.toggle("open")),
  );
});
const colorScheme=matchMedia("(prefers-color-scheme: dark)")
function paper(v:string){
  if(!["light","white","green","dark","system"].includes(v))return
  if(v!=="system"&&v!=="dark")localStorage.lightTheme=v
  localStorage.themeMode=v==="system"?"system":"manual"
  localStorage.theme=doc.dataset.theme=v==="system"?(colorScheme.matches?"dark":localStorage.lightTheme||"light"):v
  dispatchEvent(new Event("gx:prefs"))
}
colorScheme.addEventListener("change",()=>{if(localStorage.themeMode==="system")paper("system")})
window.addEventListener("gx:paper",ev=>paper((ev as CustomEvent).detail))
click("theme", () => {
  localStorage.themeMode="manual"
  const cur = doc.dataset.theme;
  if (cur && cur !== "dark") localStorage.lightTheme = cur;
  localStorage.theme = doc.dataset.theme =
    cur === "dark" ? localStorage.lightTheme || "light" : "dark";
  dispatchEvent(new Event("gx:prefs"));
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
const posFromLanguage = sessionStorage.position;
if (posFromLanguage) {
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
if (
  import.meta.env.PROD &&
  !window.GuanxiangFiles &&
  "serviceWorker" in navigator
)
  navigator.serviceWorker.register(root + "sw.js").catch(() => {});
click("share", () => import("./extras").then((m) => m.shareCard()));
const reader = $("reader");
if (reader) {
  const id = reader.dataset.id!,
    mode = $<HTMLSelectElement>("mode");
  localStorage.last = route;
  set("streak:" + day, day);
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
    if (pos && !posFromLanguage) onReady(() => scrollTo(0, pos));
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
if ($("wingText")) {
  const mode = $<HTMLSelectElement>("wingMode");
  mode.value = localStorage.mode || "0";
  $("wingText").parentElement!.dataset.mode = mode.value;
  choose("wingMode", (v) => {
    localStorage.mode = v;
    $("wingText").parentElement!.dataset.mode = v;
  });
  click("speech", () =>
    speak(
      all("#wingText p")
        .filter((x) => x.offsetWidth)
        .map((x) => x.textContent)
        .join("。"),
    ),
  );
  const position = "position:" + route;
  if (!posFromLanguage && !location.hash && Number(localStorage[position]))
    onReady(() => scrollTo(0, Number(localStorage[position])));
  addEventListener("scroll", () => (localStorage[position] = scrollY), {
    passive: true,
  });
  set("streak:" + day, day);
  set("chapter:" + route, day);
}
window.speechSynthesis?.getVoices();
let finishSpeech: (() => void) | undefined;
let loadingVoices = false;
async function speak(text: string) {
  if (loadingVoices || !text.trim()) return;
  if (!("speechSynthesis" in window))
    return alert(t("浏览器暂不" + "" + "" + "支持朗读", "瀏覽器暫不支援朗讀"));
  if (finishSpeech || speechSynthesis.speaking) {
    finishSpeech?.();
    speechSynthesis.cancel();
    return;
  }
  let voices = speechSynthesis.getVoices();
  if (!voices.length) {
    loadingVoices = true;
    await new Promise<void>((resolve) => {
      const done = () => {
        speechSynthesis.removeEventListener("voiceschanged", done);
        resolve();
      };
      speechSynthesis.addEventListener("voiceschanged", done);
      setTimeout(done, 350);
    });
    loadingVoices = false;
    voices = speechSynthesis.getVoices();
  }
  voices = voices.filter(
    (v) => v.localService && /^(zh|cmn|yue)/i.test(v.lang),
  );
  if (!voices.length)
    return alert(
      t(
        "未找到本机中文语音，请安装中文语音包后重试",
        "找不到本機中文語音，請安裝中文語音包後重試",
      ),
    );
  const music = $<HTMLAudioElement>("ambient"),
    playing = music && !music.paused;
  if (playing) music.pause();
  const resume = () => {
    if (finishSpeech !== resume) return;
    finishSpeech = undefined;
    if (playing && music.hasAttribute("src")) void music.play().catch(() => {});
  };
  finishSpeech = resume;
  text
    .split(/[。\n]/)
    .filter(Boolean)
    .forEach((p, i, parts) => {
      const u = new SpeechSynthesisUtterance(p);
      u.rate = Number(localStorage.rate) || 1;
      u.voice =
        voices.find((x) => x.voiceURI === localStorage.voice) ||
        voices.find((v) => v.lang === (hant ? "zh-TW" : "zh-CN")) ||
        voices[0];
      if (i === parts.length - 1) u.onend = resume;
      u.onerror = () => {
        if (finishSpeech === resume) {
          resume();
          speechSynthesis.cancel();
        }
      };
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
          ? t("六十四卦主题画廊。", "六十四卦主題畫廊。")
          : "";
    list.forEach((x) => (x.hidden = false));
  };
  all("[data-view]").forEach(
    (el) =>
      (el.onclick = () => {
        $<HTMLInputElement>("filter").value = "";
        $("count").textContent = "";
        layout(el.dataset.view!);
      }),
  );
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

all("[data-say]").forEach((n) => (n.onclick = () => speak(n.dataset.say!)));
if ($("completeLesson")) {
  const k = "lesson:" + $("completeLesson").dataset.lesson;
  const done = () =>
    ($("completeLesson").textContent = "✓ " + t("已学完", "已學完"));
  get(k).then((v) => {
    if (v) done();
  });
  click("completeLesson", async () => {
    await set("streak:" + day, day);
    await set(k, day);
    done();
  });
}
if (reader || $("wingText"))
  import("./annotate").then((m) => m.attach(route, hant, day));
async function activate() {
  if ($("cards")) (await import("./cards")).startCards();
  if ($("filter")) await (await import("./search")).enhance(base, hant);
  if (document.querySelector("[data-to-cards]")) {
    const { originLinks } = await import("./card-navigation");
    onReady(originLinks);
  }
}
void activate();
if($("cg-open")) $("cg-open").onclick=async()=>{const m=await import("./card-study");await m.showStudy(t)}
if($("cg-open")||$("cg-daily")){
 import("./card-home").then(m=>m.portal(t))
}
for(const button of document.querySelectorAll<HTMLButtonElement>("[data-study-settings]"))
 button.onclick=async()=>{const m=await import("./card-feedback");m.settings(t,()=>{if($("cg-daily"))import("./card-home").then(m=>m.portal(t))})}
for(const entry of document.querySelectorAll<HTMLAnchorElement>("[data-card-entry]")){
  entry.addEventListener("click",ev=>{
    if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return;
    try { sessionStorage.setItem("gx:training:"+root,JSON.stringify({from:$("interactive").dataset.tool,mode:entry.dataset.cardEntry,expires:Date.now()+60000})) } catch {}
  })
}
