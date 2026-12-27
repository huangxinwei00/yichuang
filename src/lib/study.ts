import { decode, type Row } from './card-records'
import { engine } from './card-practice'
import { restoreRows } from './card-store'
import { preview } from './card-import'
import { profile } from "./personal";
import type { Context, Book } from "./tools";
const encoder = new TextEncoder();
const encode = (b: ArrayBuffer) => Array.from(new Uint8Array(b));
async function keyFor(pass: string, salt: Uint8Array<ArrayBuffer>) {
  const raw = await crypto.subtle.importKey(
    "raw",
    encoder.encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", iterations: 600000, salt, hash: "SHA-256" },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function protect(text: string, pass: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFor(pass, salt);
  return JSON.stringify({
    v: 1,
    salt: [...salt],
    iv: [...iv],
    cipher: encode(
      await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        encoder.encode(text),
      ),
    ),
  });
}
function validRecord(key: string, value: unknown) {
  const [type, ...rest] = key.split(":"),
    id = rest.join(":");
  const day = typeof value === "number" && Number.isSafeInteger(value);
  if (!id || id.length > 500) return false;
  if (
    ["read", "wrong", "note", "fav"].includes(type) &&
    !/^(?:[1-9]|[1-5]\d|6[0-4])$/.test(id)
  )
    return false;
  if (
    ["review", "interval"].includes(type) &&
    !/^(?:[1-9]|[1-5]\d|6[0-4])(?::[1-7])?$/.test(id)
  )
    return false;
  if (type.startsWith("card")) return typeof value === "string";
  switch (type) {
    case "daily":
    case "journal":
      return /^\d+$/.test(id) && typeof value === "string";
    case "test":
      return /^\d+$/.test(id) && day && value >= 0 && value <= 8;
    case "pref":
      return (
        typeof value === "string" &&
        value.length < 500 &&
        (!["width", "bodyfont", "leading"].includes(id) ||
          /^(720px|820px|980px|system-ui|Kai|SimSun|sans-serif|1\.7|2|2\.4)$/.test(
            value,
          ))
      );
    case "fav":
      return typeof value === "boolean";
    case "note":
    case "vocab":
      return typeof value === "string";
    case "mark": {
      if (typeof value !== "string") return false;
      const meta = JSON.parse(value.split("\n")[0]);
      return (
        [0, 1, 2].includes(meta.color) &&
        Array.isArray(meta.parts) &&
        meta.parts.every(
          (part: unknown) =>
            Array.isArray(part) &&
            part.length === 3 &&
            part.every(Number.isSafeInteger),
        )
      );
    }
    default:
      return day;
  }
}
export async function restore(s: string, pass: string) {
  let data = JSON.parse(s);
  if (data.v !== 1) throw Error();
  if (data.cipher) {
    const key = await keyFor(pass, new Uint8Array(data.salt));
    data = JSON.parse(
      new TextDecoder().decode(
        await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: new Uint8Array(data.iv) },
          key,
          new Uint8Array(data.cipher),
        ),
      ),
    );
  }
  if (
    data.v !== 1 ||
    !Array.isArray(data.rows) ||
    new Set(data.rows.map((p: unknown[]) => p?.[0])).size !==
      data.rows.length ||
    !data.rows.every(
      (p: unknown[]) =>
        Array.isArray(p) &&
        p.length === 2 &&
        typeof p[0] === "string" &&
        /^(carddraft|cardrun|cardwrong|cardday|fav|read|journal|word|note|test|wrong|review|daily|chapter|lesson|mark|streak|interval|vocab|pref):.+$/.test(
          p[0],
        ) &&
        validRecord(p[0], p[1]),
    )
  )
    throw Error();
  decode(data.rows);
  return data.rows;
}
export async function study(
  ctx: Context,
  book: Book[],
  render: (s: string) => void,
  btn: (id: string, t: string) => string,
) {
  const { entries, click, choose, $, base, t, del } = ctx;
  const rows = await entries<string, string | number | boolean>();
  const read = rows.filter(([k]) => k.startsWith("read:")).length;
  const prefs: Record<string, string[]> = {
    bodyfont: ["system-ui", "Kai", "SimSun", "sans-serif"],
    width: ["720px", "820px", "980px"],
    leading: ["1.7", "2", "2.4"],
    motion: ["on", "off"],
  };
  const defaults: Record<string, string> = {
    bodyfont: "system-ui",
    width: "820px",
    leading: "2",
    motion: "on",
  };
  const prefLabels = [
    t("字体", "字體"),
    t("阅读宽度", "閱讀寬度"),
    t("行距", "行距"),
    t("动画", "動畫"),
  ];
  const prefOptLabels = [
    [
      t("系统", "系統"),
      t("文楷", "文楷"),
      t("宋体", "宋體"),
      t("黑体", "黑體"),
    ],
    [t("窄", "窄"), t("中", "中"), t("宽", "寬")],
    [t("紧凑", "緊湊"), t("标准", "標準"), t("宽松", "寬鬆")],
    [t("开启", "開啟"), t("关闭", "關閉")],
  ];
  render(
    "<h2>" +
      t("已读 ", "已讀 ") +
      read +
      t(" / 64 卦", " / 64 卦") +
      '</h2><progress max="64" value="' +
      read +
      '"></progress><p>' +
      (read === 64
        ? t("遍览群卦", "遍覽群卦")
        : read
          ? t("初识阴阳", "初識陰陽")
          : t("从阅读第一卦开始", "從閱讀第一卦開始")) +
      '</p><div class="panel row">' +
      Object.entries(prefs)
        .map(([k, opts], i) => {
          const cur =
            k === "motion"
              ? document.documentElement.dataset.motion || defaults[k]
              : localStorage[k] || defaults[k];
          return (
            "<label>" +
            prefLabels[i] +
            ' <select id="' +
            k +
            '">' +
            opts
              .map(
                (x, j) =>
                  '<option value="' +
                  x +
                  '" ' +
                  (x === cur ? "selected" : "") +
                  ">" +
                  prefOptLabels[i][j] +
                  "</option>",
              )
              .join("") +
            "</select></label>"
          );
        })
        .join("") +
      "</div><h2>" +
      t("收藏、笔记与日记", "收藏、筆記與日記") +
      '</h2><input type="search" id="findnote" placeholder="' +
      t("搜索记录", "搜尋記錄") +
      '"/><div id="records"></div><div class="panel"><h2>' +
      t("本地备份", "本地備份") +
      "</h2><p>" +
      t(
        "记录只保存在本机。含卦牌进度的备份请使用新版恢复。密码留空导出明文，设置密码后加密。密码遗失无法恢复。",
        "記錄只儲存在本機。含卦牌進度的備份請使用新版恢復。密碼留空匯出明文，設定密碼後加密。密碼遺失無法恢復。",
      ) +
      '</p><input id="pass" type="password" autocomplete="new-password" placeholder="' +
      t("可选密码", "可選密碼") +
      '"/><div class="row">' +
      btn("backup", t("导出备份", "匯出備份")) +
      btn("md", t("导出 Markdown 笔记", "匯出 Markdown 筆記")) +
      '</div><hr><input type="file" aria-label="JSON" id="file" accept=".json"/><label><input type="checkbox" id="replace"/>' +
      t("替换现有记录", "替換現有記錄") +
      '</label><div class="row">' +
      btn("load", t("导入", "匯入")) +
      btn("clear", t("清空记录", "清空記錄")) +
      '</div><output id="msg"></output></div>',
  );
  if (window.GuanxiangFiles) {
    const status = document.createElement("p");
    status.textContent = t(
      "安卓离线版 · 全部经文、插画和音频已内置。卸载前请导出备份。",
      "安卓離線版 · 全部經文、插畫和音訊已內置。解除安裝前請匯出備份。",
    );
    $("interactive").append(status);
  } else if (import.meta.env.PROD)
    import("./extras")
      .then((m) =>
        m.offline(
          ctx.root,
          t(
            "离线资源 · ↓ 下载 / × 移除专用包",
            "離線資源 · ↓ 下載 / × 移除專用包",
          ),
        ),
      )
      .catch(() => {});
  for (const k of Object.keys(prefs))
    choose(k, (v) => {
      localStorage[k] = v;
      if (k === "motion") {
        document.documentElement.dataset.motion = v;
        window.dispatchEvent(new Event("gx:prefs"));
      } else {
        if (k === "bodyfont" && v === "Kai") {
          const extended = new FontFace(
            "KaiText",
            `url("${ctx.root}fonts/book.woff2")`,
            { display: "swap" },
          );
          document.fonts.add(extended);
          document.documentElement.style.setProperty(
            "--serif",
            "Kai, KaiText, STKaiti, KaiTi, serif",
          );
        }
        document.documentElement.style.setProperty("--" + k, v);
      }
    });
  window.addEventListener("gx:prefs", () => {
    const el = $<HTMLSelectElement>("motion");
    if (el) el.value = document.documentElement.dataset.motion || "on";
  });
  await profile(ctx, rows);
  for (const [key, value] of rows) {
    if (key.startsWith("card")) continue;
    const sep = key.indexOf(":");
    const k = key.slice(0, sep),
      i = key.slice(sep + 1);
    if (
      [
        "read",
        "chapter",
        "lesson",
        "interval",
        "streak",
        "vocab",
        "pref",
      ].includes(k)
    )
      continue;
    const a = document.createElement("section");
    a.className = "panel";
    a.dataset.kind = k;
    a.dataset.when = i;
    const [guaKey, verseKey] = i.split(":");
    const verseLabels = [
      t("卦辞", "卦辭"),
      "大象",
      "初爻",
      "二爻",
      "三爻",
      "四爻",
      "五爻",
      "上爻",
    ];
    const g =
        k === "word" || k === "journal" || k === "daily" || k === "test"
          ? undefined
          : book[+guaKey - 1],
      head = document.createElement("a");
    head.className = "link";
    head.textContent =
      (
        {
          mark: t("划线", "劃線"),
          fav: "★ ",
          note: t("笔记", "筆記"),
          journal: t("日记", "日記"),
          word: t("生词", "生詞"),
          wrong: t("错题", "錯題"),
          daily: t("感悟", "感悟"),
          test: t("自测", "自測"),
          review: t("背诵", "背誦"),
        } as Record<string, string>
      )[k] +
      " · " +
      (k === "word"
        ? i
        : g
          ? g.name +
            (k === "review" ? " · " + verseLabels[+(verseKey || 0)] : "")
          : new Date(
              +i * (k === "journal" ? 1 : 86400000),
            ).toLocaleDateString());
    if (k === "mark") {
      const [page, lang] = i.split("#");
      if (/^(gua|yizhuan)\/[\w-]+\/$/.test(page))
        head.href = ctx.root + (lang === "zh-Hant" ? "hant/" : "") + page;
      head.textContent = t("划线 · ", "劃線 · ") + page;
      const desc = document.createElement("p");
      desc.textContent = String(value).split("\n").slice(1).join("\n");
      a.append(desc);
    }
    if (g) head.href = base + g.url;
    a.append(head);
    if (["note", "daily", "journal"].includes(k)) {
      const p = document.createElement("textarea");
      p.ariaLabel = head.textContent;
      p.value = String(value);
      p.rows = 4;
      p.onchange = () => ctx.set(key, p.value);
      a.append(p);
    }
    if (k === "test") head.append(" " + value + "/8");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = " ×";
    remove.ariaLabel = t("删除", "刪除");
    remove.onclick = async () => {
      if (confirm(t("删除这条记录？", "刪除這條記錄？"))) {
        await del(key);
        if (k === "review") await del("interval:" + i);
        a.remove();
      }
    };
    a.append(remove);
    $("records").append(a);
  }
  for (const id of ["kind", "dateFilter", "categoryFilter"])
    choose(id, () => $("findnote").dispatchEvent(new Event("input")));
  choose("findnote", (v) => {
    const q = v.toLowerCase().trim();
    ctx
      .all("#records section")
      .forEach(
        (e) =>
          (e.hidden =
            (!!$<HTMLInputElement>("kind").value &&
              e.dataset.kind !== $<HTMLInputElement>("kind").value) ||
            (!!$<HTMLInputElement>("dateFilter").value &&
              (e.dataset.kind !== "journal" ||
                new Date(+e.dataset.when!).toLocaleDateString("sv-SE") !==
                  $<HTMLInputElement>("dateFilter").value)) ||
            (!!$<HTMLInputElement>("categoryFilter").value &&
              (e.dataset.kind !== "journal" ||
                !e
                  .querySelector("textarea")
                  ?.value.includes(
                    $<HTMLInputElement>("categoryFilter").value,
                  ))) ||
            !(
              (e.innerText || "") +
              " " +
              (e.querySelector("textarea")?.value || "")
            )
              .toLowerCase()
              .includes(q)),
      );
  });
  function download(text: string, name: string) {
    if (window.GuanxiangFiles) {
      const reader = new FileReader();
      reader.onload = () =>
        window.GuanxiangFiles?.save(name, String(reader.result).split(",")[1]);
      reader.readAsDataURL(new Blob([text]));
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const pass = () => $<HTMLInputElement>("pass").value;
  const preferences = [
    "width",
    "bodyfont",
    "leading",
    "theme",
    "mode",
    "size",
    "rate",
    "motion",
    "volume",
    "voice",
    "recitePlan",
  ];
  click("backup", async () => {
    const text = JSON.stringify({
      v: 1,
      rows: [
        ...(await entries()),
        ...preferences
          .filter((k) => localStorage[k] != null)
          .map((k) => ["pref:" + k, localStorage[k]]),
      ],
    });

    download(pass() ? await protect(text, pass()) : text, "guanxiang.json");
    localStorage.lastBackup = String(ctx.day);
  });
  click("md", async () => {
    const allEntries = await entries<string, string>();
    const sections = allEntries
      .filter(([k]) => /^(note|journal|daily|mark):/.test(k))
      .map(([k, v]) => {
        const sep = k.indexOf(":");
        const type = k.slice(0, sep),
          id = k.slice(sep + 1);
        const heading =
          type === "mark"
            ? t("划线", "劃線") + " · " + id.split("#")[0]
            : type === "note"
              ? t("笔记 · ", "筆記 · ") + (book[+id - 1]?.name || id)
              : type === "journal"
                ? t("日记 · ", "日記 · ") + new Date(+id).toLocaleString()
                : t("感悟 · ", "感悟 · ") +
                  new Date(+id * 86400000).toLocaleDateString();
        return (
          "## " +
          heading +
          "\n\n" +
          (type === "mark" ? v.split("\n").slice(1).join("\n") : v)
        );
      });
    if (!sections.length) {
      $("msg").textContent = t(
        "暂无可导出的笔记、日记或感悟。",
        "暫無可匯出的筆記、日記或感悟。",
      );
      return;
    }
    download(sections.join("\n\n"), "notes.md");
  });
  click("load", async () => {
    const file = $<HTMLInputElement>("file").files?.[0];
    if (!file) {
      $("msg").textContent = t("请先选择备份文件", "請先選擇備份檔案");
      return;
    }
    try {
      let data:Row[] = await restore(await file.text(), pass());
      const replace = $<HTMLInputElement>("replace").checked;
      const previous = await entries<string,unknown>();
      const rules = engine(book);
      const incoming = decode(data,rules);
      if (!replace) {
        const cards = await preview(decode(previous,rules),incoming,t);
        if (!cards) return;
        data = [...data.filter(([k])=>!k.startsWith("card")), ...cards];
        decode(data,rules);
      }
      if (
        !confirm(
          replace
            ? t("确认替换全部记录？", "確認替換全部記錄？")
            : t("合并记录？同名将覆盖。", "合併記錄？同名將覆蓋。"),
        )
      )
        return;
      const previousPrefs = preferences.map(
        (k) => [k, localStorage.getItem(k)] as const,
      );
      try {
        if (replace) for (const k of preferences) localStorage.removeItem(k);
        for (const [k, v] of data)
          if (k.startsWith("pref:") && preferences.includes(k.slice(5)))
            localStorage.setItem(k.slice(5), String(v));
        await restoreRows(previous,data,replace);
      } catch (e) {
        for (const [k, v] of previousPrefs)
          if (v === null) localStorage.removeItem(k);
          else localStorage.setItem(k, v);
        throw e;
      }
      location.reload();
    } catch {
      $("msg").textContent = t(
        "文件、密码或记录有冲突，导入失败，请重新检查",
        "檔案、密碼或記錄有衝突，匯入失敗，請重新檢查",
      );
    }
  });
  click("clear", async () => {
    if (confirm(t("永久删除全部个人记录？", "永久刪除全部個人記錄？"))) {
      await ctx.clear();
      localStorage.clear();
      location.reload();
    }
  });
}
