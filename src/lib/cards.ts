import { signal } from "./card-feedback";
import { training } from "./card-training";
import { indexCards, type Layout } from "./card-types";
import { layouts } from "./card-layouts";
import { demo } from "./card-demo";
import { receive, handoff } from "./card-navigation";

export function startCards() {
  const get = (key: string) => document.getElementById("hc-" + key)!;
  const root = document.documentElement.dataset.root!,
    hant = document.documentElement.lang === "zh-Hant";
  const t = (cn: string, tw: string) => (hant ? tw : cn);
  const deck = Array.from(
    get("static").querySelectorAll<HTMLAnchorElement>("[data-id]"),
    (a) => ({
      id: Number(a.dataset.id),
      binary: a.dataset.b!,
      title: a.dataset.title!,
      name: a.dataset.name!,
      tr: a.dataset.tr!,
      node: a,
      url: a.pathname.slice(document.documentElement.dataset.base!.length),
    }),
  );
  const { ids, byBits } = indexCards(deck),
    maps = layouts(byBits);
  const s = receive();
  const source = s?.to === "cards" && (ids.has(s.id) || s.id === 0) ? s : null;
  const origin = ids.get(source?.id);
  const read = get("read") as HTMLAnchorElement,
    back = get("source") as HTMLAnchorElement;
  if (origin) {
    back.href = origin.node.href;
    back.textContent =
      "← " + t("返回", "返回") + "《" + origin.name + "》" + t("原文", "原文");
    back.hidden = false;
    back.dataset.reader = "";
  }
  document
    .querySelectorAll<HTMLAnchorElement>("#cards [data-reader],#hc-static a")
    .forEach((a) =>
      a.addEventListener("click", async (e) => {
        const returning =
          source && (a === back || (!source.id && a !== read && !a.dataset.id));
        if (!navigator.onLine && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          const available = await window.caches
            ?.match(a.href)
            .catch(() => undefined);
          if (!available) {
            get("notice").textContent = t(
              "请联网下载「卦辞与译注」离线包后再读原文。",
              "請聯網下載「卦辭與譯注」離線包後再讀原文。",
            );
            get("notice").scrollIntoView({ block: "nearest" });
            return;
          }
          if (returning) handoff({ ...source, to: "return" });
          location.assign(a.href);
        } else if (
          returning &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.shiftKey &&
          !e.altKey
        )
          handoff({ ...source, to: "return" });
      }),
    );
  const narrow = matchMedia("(max-width:820px)");
  const grid = get("grid"),
    scroll = get("scroll"),
    group = get("group") as HTMLSelectElement;
  const tris = t("乾兑离震巽坎艮坤", "乾兌離震巽坎艮坤");
  const levels = t(
    "本宫 一世 二世 三世 四世 五世 游魂 归魂",
    "本宮 一世 二世 三世 四世 五世 遊魂 歸魂",
  ).split(" ");
  const rules = {
    king: t(
      "依通行卦序排列。上经 01–30，下经 31–64。相邻两卦多成综卦。",
      "依通行卦序排列。上經 01–30，下經 31–64。相鄰兩卦多成綜卦。",
    ),
    square: t(
      "行看下卦，列看上卦。两轴皆按乾兑离震巽坎艮坤。",
      "行看下卦，列看上卦。兩軸皆按乾兌離震巽坎艮坤。",
    ),
    circle: t(
      "南上北下，从乾顺时针读。相对两卦六爻全部相反。",
      "南上北下，從乾順時針讀。相對兩卦六爻全部相反。",
    ),
    palace: t(
      "每行一宫。从本宫到五世，再看游魂、归魂。",
      "每行一宮。從本宮到五世，再看遊魂、歸魂。",
    ),
  };
  let layout: Layout = "king",
    id = origin?.id || 1,
    compact = narrow.matches,
    offset = 0,
    zoom = 1,
    rotation = 0;
  const selected = () => maps[layout].slot(id) - 1;
  offset = Math.floor(selected() / 8);
  const format = (n: number) => String(n).padStart(2, "0");
  const tabs = Array.from(get("layouts").querySelectorAll("button"));
  const showDemo = demo(
    get,
    t,
    ids,
    (b) => byBits.get(b)!.id,
    (n) => select(n, true),
  );
  function coordinate(i: number) {
    const r = Math.floor(i / 8),
      c = i % 8;
    if (layout === "square") return "下" + tris[r] + " · 上" + tris[c];
    if (layout === "palace") {
      const curr = ids.get(maps.palace.order[i])!,
        prev = ids.get(maps.palace.order[i - 1]);
      const moved =
        c && prev
          ? [...curr.binary]
              .map((v, j) => (v !== prev.binary[j] ? "初二三四五上"[j] : ""))
              .join("")
          : "";
      return (
        tris[r] +
        t("宫", "宮") +
        " · " +
        levels[c] +
        (moved ? " · " + moved + t("爻变", "爻變") : "")
      );
    }
    if (layout === "circle")
      return (
        t("对径", "對徑") +
        " · " +
        ids.get(maps.circle.order[(i + 32) % 64])!.title
      );
    return i < 30 ? t("上经", "上經") : t("下经", "下經");
  }
  function draw() {
    const { order } = maps[layout],
      idx = selected(),
      ring = layout === "circle" && !compact,
      axis = layout === "square" || layout === "palace";
    get("coordinate").textContent =
      ids.get(id)!.name + " · " + (idx + 1) + " / 64 · " + coordinate(idx);
    get("rule").textContent = rules[layout];
    get("view").textContent = compact
      ? t("查看全盘", "查看全盤")
      : t("八格分组", "八格分組");
    get("pages").hidden = !compact;
    get("zoom").hidden = compact;
    get("turn").hidden = !ring;
    get("scale").textContent = Math.round(zoom * 100) + "%";
    group.replaceChildren();
    for (let i = 0; i < 8; i++)
      group.add(
        new Option(
          (axis ? tris[i] + " · " : "") + (i * 8 + 1) + "–" + (i * 8 + 8),
          String(i),
        ),
      );
    group.value = String(offset);
    tabs.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.layout === layout)),
    );
    grid.className =
      "hc-grid " +
      (ring ? "hc-ring" : compact ? "hc-compact" : axis ? "hc-axis" : "");
    grid.style.width = compact ? "100%" : zoom * 100 + "%";
    grid.style.minWidth = compact
      ? "0"
      : Math.max(ring ? 560 : 0, (ring ? 580 : axis ? 580 : 540) * zoom) + "px";
    grid.replaceChildren();
    function label(text: string, on = false) {
      const l = document.createElement("span");
      l.textContent = text;
      l.className = "hc-label" + (on ? " hc-on" : "");
      grid.append(l);
      return l;
    }
    const cols = layout === "square" ? [...tris] : levels;
    if (axis && !compact) {
      label(layout === "square" ? "下＼上" : t("宫", "宮"));
      cols.forEach((x, i) => label(x, i === idx % 8));
    }
    if (ring) {
      const center = label(ids.get(id)!.title + " · " + coordinate(idx));
      center.className = "hc-center";
      ["南", "西", "北", "東"].forEach((x, i) => {
        const l = label(!hant && i === 3 ? "东" : x);
        l.className = "hc-pole";
        l.style.setProperty("--angle", i * 90 + rotation + "deg");
      });
    }
    order.forEach((n, i) => {
      if (compact && Math.floor(i / 8) !== offset) return;
      if (!compact && axis && i % 8 === 0)
        label(tris[i / 8], Math.floor(idx / 8) === i / 8);
      const c = ids.get(n)!,
        b = document.createElement("button");
      b.tabIndex =
        n === id ||
        (compact && offset !== Math.floor(idx / 8) && i === offset * 8)
          ? 0
          : -1;
      b.className = "hc-tile";
      b.dataset.slot = String(i + 1);
      b.dataset.card = String(n);
      b.setAttribute("aria-pressed", String(n === id));
      b.setAttribute(
        "aria-label",
        i + 1 + " · " + c.title + " · " + coordinate(i),
      );
      const num = document.createElement("small");
      num.textContent = compact && axis ? cols[i % 8] : format(n);
      const name = document.createElement("span");
      name.textContent = c.name;
      b.append(num, c.node.querySelector("svg")!.cloneNode(true), name);
      if (layout === "king" && i === 30) b.classList.add("hc-divider");
      if (ring) {
        const angle = ((((i - 0.5) * 360) / 64 + rotation) * Math.PI) / 180;
        const radius = i % 2 ? 38 : 46;
        b.style.left = 50 + radius * Math.sin(angle) + "%";
        b.style.top = 50 - radius * Math.cos(angle) + "%";
        if (i === (idx + 32) % 64) b.classList.add("hc-opposite");
      }
      b.onclick = () => select(n, false);
      grid.append(b);
    });
  }
  function locate(focus = true) {
    const tile = grid.querySelector<HTMLElement>('[data-card="' + id + '"]')!;
    scroll.scrollLeft =
      tile.offsetLeft + (tile.offsetWidth - scroll.clientWidth) / 2;
    scroll.scrollTop =
      tile.offsetTop + (tile.offsetHeight - scroll.clientHeight) / 2;
    if (focus) tile.focus({ preventScroll: true });
  }
  function redraw(focus = false) {
    offset = Math.floor(selected() / 8);
    draw();
    locate(focus);
  }
  function face(reverse: boolean) {
    get("front").hidden = reverse;
    get("back").hidden = !reverse;
    get("flip").textContent = reverse
      ? t("翻回卦画", "翻回卦畫")
      : t("翻牌看卦义", "翻牌看卦義");
  }
  function select(n: number, move: boolean, initial = false) {
    if (initial || id !== n) face(false);
    id = n;
    const c = ids.get(id)!,
      tpl = c.node.querySelector("template")!.content;
    get("tr").textContent = format(n) + " · 上" + c.tr[1] + " 下" + c.tr[0];
    get("name").textContent = c.title;
    get("pron").textContent = c.name + " · " + c.node.dataset.py;
    get("tag").textContent = tpl.querySelector("strong")!.textContent;
    const [j, note] = tpl.querySelectorAll("p");
    get("judgment").textContent = j.textContent;
    get("note").textContent = note.textContent;
    get("mark").replaceChildren(c.node.querySelector("svg")!.cloneNode(true));
    const img = get("art") as HTMLImageElement;
    img.onerror = () => (img.hidden = true);
    img.onload = () => (img.hidden = false);
    img.src = root + "images/" + format(n) + "-sm.webp";
    read.href = c.node.href;
    showDemo(id);
    redraw(!initial);
    if (move || (!initial && narrow.matches)) {
      get("detail").focus({ preventScroll: true });
      get("detail").scrollIntoView({ block: "nearest" });
    }
  }
  tabs.forEach(
    (b) =>
      (b.onclick = () => {
        layout = b.dataset.layout as Layout;
        rotation = 0;
        zoom = 1;
        redraw();
      }),
  );
  get("view").onclick = () => {
    compact = !compact;
    zoom = 1;
    redraw();
  };
  group.onchange = () => {
    offset = Number(group.value);
    draw();
  };
  get("prev").onclick = () => {
    offset = (offset + 7) % 8;
    draw();
  };
  get("next").onclick = () => {
    offset = (offset + 1) % 8;
    draw();
  };
  for (const [key, delta] of [
    ["less", -1],
    ["more", 1],
  ] as const)
    get(key).onclick = () => {
      zoom = Math.min(2, Math.max(0.8, zoom + delta * 0.2));
      redraw();
    };
  for (const [key, delta] of [
    ["left", -1],
    ["right", 1],
  ] as const)
    get(key).onclick = () => {
      rotation += (delta * 360) / 64;
      redraw();
    };
  get("reset").onclick = () => {
    rotation = 0;
    zoom = 1;
    redraw();
  };
  get("jump").onclick = () => {
    get("demo").focus({ preventScroll: true });
    get("demo").scrollIntoView({ block: "start" });
  };
  get("return").onclick = get("locate").onclick = () => {
    redraw(true);
    scroll.scrollIntoView({ block: "nearest" });
  };
  grid.onkeydown = (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (!b) return;
    const jump = layout === "circle" ? 1 : compact ? 4 : 8;
    const d: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowUp: -jump,
      ArrowDown: jump,
    };
    if (!d[e.key]) return;
    e.preventDefault();
    const i = (Number(b.dataset.slot) - 1 + d[e.key] + 64) % 64;
    if (compact && Math.floor(i / 8) !== offset) {
      offset = Math.floor(i / 8);
      draw();
    }
    grid.querySelector<HTMLElement>('[data-slot="' + (i + 1) + '"]')!.focus();
  };
  get("flip").onclick = () => {
    void signal("flip");
    const card = get("card");
    card.getAnimations().forEach((a) => a.cancel());
    face(!get("front").hidden);
    if (
      document.documentElement.dataset.motion !== "off" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      card.animate(
        [
          { transform: "perspective(900px) rotateY(-90deg)" },
          { transform: "none" },
        ],
        { duration: 300 },
      );
  };
  narrow.onchange = () => {
    compact = narrow.matches;
    redraw();
  };
  get("static").hidden = true;
  get("live").hidden = false;
  select(id, false, true);
  if (origin) get("detail").focus();
  training(
    deck,
    t,
    () => ({ layout, id, offset }),
    () => document.dispatchEvent(new Event("gx:train")),
  );
}
