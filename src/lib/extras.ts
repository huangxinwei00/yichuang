export async function offline(root: string, title: string) {
  if (!("serviceWorker" in navigator) || !("caches" in window)) return;
  const reg = await navigator.serviceWorker.ready;
  const {
    packs,
    version,
  }: { packs: { files: string[]; bytes: number }[]; version: string } =
    await fetch(root + "packs.json").then((r) => r.json());
  const prefix = "guanxiang:" + reg.scope + ":" + version + ":";
  const panel = document.createElement("section");
  panel.className = "panel";
  const heading = document.createElement("h2");
  heading.textContent = title;
  panel.append(heading);
  const help = document.createElement("p");
  help.textContent =
    document.documentElement.lang === "zh-Hant"
      ? "插畫兩種規格均含 192 幅，下載其中一種即可離線看圖。"
      : "插画两种规格均含 192 幅，下载其中一种即可离线看图。";
  panel.append(help);
  document.getElementById("interactive")!.append(panel);
  const hant = document.documentElement.lang === "zh-Hant";
  const labels = hant
    ? [
        "應用核心",
        "卦辭與譯注",
        "十翼與譯文",
        "教程與工具",
        "插畫 · 標準圖",
        "音樂與環境音",
        "插畫 · 省流圖",
      ]
    : [
        "应用核心",
        "卦辞与译注",
        "十翼与译文",
        "教程与工具",
        "插画 · 标准图",
        "音乐与环境音",
        "插画 · 省流图",
      ];
  const report = document.createElement("output");
  async function stats() {
    if (!navigator.storage?.estimate) return;
    const { usage, quota } = await navigator.storage.estimate();
    report.textContent =
      "已用 " +
      ((usage || 0) / 1048576).toFixed(1) +
      " MB / " +
      Math.round((quota || 0) / 1048576) +
      " MB";
  }
  for (const [i, pack] of packs.entries()) {
    let ready = false;
    const key = prefix + i;
    const button = document.createElement("button");
    button.className = "btn";
    button.style.margin = "6px";
    async function update() {
      const cached = (await caches.has(key))
        ? (await (await caches.open(key)).keys()).length
        : 0;
      const count = i === 0 ? Math.max(0, cached - 1) : cached;
      ready = count === pack.files.length;
      button.textContent =
        (ready
          ? i === 0
            ? "✓ "
            : "× "
          : count
            ? "↻ " + count + "/" + pack.files.length + " "
            : "↓ ") +
        labels[i] +
        " " +
        (pack.bytes / 1048576).toFixed(1) +
        " MB";
    }
    await update();
    if (i === 0 && ready) button.disabled = true;
    button.onclick = async () => {
      button.disabled = true;
      try {
        if (ready) {
          await caches.delete(key);
          const runtime = await caches.open(prefix + "runtime");
          await Promise.all(
            pack.files.map((f) =>
              runtime.delete(root + f.slice(2), { ignoreSearch: true }),
            ),
          );
        } else {
          const cache = await caches.open(key);
          const existing = new Set((await cache.keys()).map((r) => r.url));
          const missing = pack.files.filter(
            (f) => !existing.has(new URL(f, reg.scope).href),
          );
          for (let n = 0; n < missing.length; n += 6) {
            button.textContent = existing.size + n + " / " + pack.files.length;
            await cache.addAll(
              missing
                .slice(n, n + 6)
                .map(
                  (f) => new Request(root + f.slice(2), { cache: "reload" }),
                ),
            );
          }
        }
        await stats();
      } catch {
        report.textContent = hant
          ? "下載失敗，請檢查網路與儲存空間。"
          : "下载失败，请检查网络与存储空间。";
      } finally {
        await update();
        button.disabled = i === 0 && ready;
      }
    };
    panel.append(button);
  }
  panel.append(report);
  await stats();
}
export async function shareCard(
  title?: string,
  quote?: string,
  cover?: string,
  source?: string,
) {
  const QR = await import("qrcode");
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1200;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#f8f5ee";
  c.fillRect(0, 0, 900, 1200);
  const art = new Image();
  art.src =
    cover ||
    document.querySelector<HTMLImageElement>("#reader>img")?.src ||
    document.documentElement.dataset.root + "images/hero.webp";
  await art.decode();
  if (art.width < art.height * 1.4) {
    c.fillStyle = "#efe9dc";
    c.fillRect(0, 0, 900, 450);
    const scale = Math.min(900 / art.width, 450 / art.height),
      dw = art.width * scale,
      dh = art.height * scale;
    c.drawImage(art, (900 - dw) / 2, (450 - dh) / 2, dw, dh);
  } else {
    const w = Math.min(art.width, 2 * art.height),
      h = w / 2;
    c.drawImage(
      art,
      (art.width - w) / 2,
      (art.height - h) / 2,
      w,
      h,
      0,
      0,
      900,
      450,
    );
  }
  await document.fonts?.load("60px Kai").catch(() => {});
  const hant = document.documentElement.lang === "zh-Hant";
  c.fillStyle = "#a6382c";
  c.font = "60px Kai";
  c.fillText(title || document.querySelector("h1")!.innerText, 72, 575, 756);
  c.fillStyle = "#282623";
  c.font = "40px Kai";
  const raw = quote || document.querySelectorAll(".classic")[2].textContent!;
  const s = raw.length > 72 ? raw.slice(0, 71) + "…" : raw;
  for (let i = 0; i < s.length; i += 18)
    c.fillText(s.slice(i, i + 18), 72, 690 + Math.floor(i / 18) * 69);
  c.font = "42px Kai";
  c.fillText(hant ? "觀象 · 周易研習館" : "观象 · 周易研习馆", 72, 1080);
  if (window.GuanxiangFiles) {
    window.GuanxiangFiles.save(
      "guanxiang.png",
      canvas.toDataURL("image/png").split(",")[1],
    );
    return;
  }
  const qr = await QR.toCanvas(source || location.origin + location.pathname, {
    width: 182,
  });
  c.drawImage(qr, 650, 964);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = "guanxiang.png";
  a.click();
}
