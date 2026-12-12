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
  document.getElementById("interactive")!.append(panel);
  const hant = document.documentElement.lang === "zh-Hant";
  const labels = hant
    ? ["應用核心", "卦辭與譯注", "十翼原文", "教程與工具", "高清插畫"]
    : ["应用核心", "卦辞与译注", "十翼原文", "教程与工具", "高清插画"];
  const report = document.createElement("output");
  async function stats() {
    const { usage, quota } = await navigator.storage.estimate();
    report.textContent =
      "已用 " +
      ((usage || 0) / 1048576).toFixed(1) +
      " MB / " +
      Math.round((quota || 0) / 1048576) +
      " MB";
  }
  for (const [i, pack] of packs.entries()) {
    const key = prefix + i;
    const button = document.createElement("button");
    button.className = "btn";
    button.style.margin = "6px";
    async function update() {
      button.textContent =
        ((await caches.has(key)) ? "× " : "↓ ") +
        labels[i] +
        " " +
        (pack.bytes / 1048576).toFixed(1) +
        " MB";
    }
    await update();
    button.onclick = async () => {
      button.disabled = true;
      try {
        if (await caches.has(key)) {
          await caches.delete(key);
        } else {
          const cache = await caches.open(key);
          for (let n = 0; n < pack.files.length; n += 6) {
            button.textContent = n + " / " + pack.files.length;
            await cache.addAll(
              pack.files.slice(n, n + 6).map((f) => root + f.slice(2)),
            );
          }
        }
        await stats();
      } catch {
        await caches.delete(key);
        report.textContent = hant
          ? "下載失敗，請檢查網路與儲存空間。"
          : "下载失败，请检查网络与存储空间。";
      } finally {
        button.disabled = false;
        await update();
      }
    };
    panel.append(button);
  }
  panel.append(report);
  await stats();
}
export async function shareCard() {
  const QR = await import("qrcode");
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1200;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#f8f5ee";
  c.fillRect(0, 0, 900, 1200);
  const art = new Image();
  art.src =
    document.querySelector<HTMLImageElement>("#reader>img")?.src ||
    document.documentElement.dataset.root + "images/hero.webp";
  await art.decode();
  c.drawImage(art, 0, 0, 900, 450);
  await document.fonts?.load("60px Kai").catch(() => {});
  const hant = document.documentElement.lang === "zh-Hant";
  c.fillStyle = "#a6382c";
  c.font = "60px Kai";
  c.fillText(document.querySelector("h1")!.innerText, 72, 575);
  c.fillStyle = "#282623";
  c.font = "40px Kai";
  const s = document.querySelectorAll(".classic")[2].textContent!;
  for (let i = 0; i < s.length; i += 18)
    c.fillText(s.slice(i, i + 18), 72, 690 + Math.floor(i / 18) * 69);
  c.font = "42px Kai";
  c.fillText(hant ? "觀象 · 周易研習館" : "观象 · 周易研习馆", 72, 1080);
  const qr = await QR.toCanvas(location.origin + location.pathname, {
    width: 182,
  });
  c.drawImage(qr, 650, 964);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = "guanxiang.png";
  a.click();
}
