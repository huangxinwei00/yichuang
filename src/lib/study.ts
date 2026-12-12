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
    !data.rows.every(
      (p: unknown[]) =>
        Array.isArray(p) &&
        p.length === 2 &&
        typeof p[0] === "string" &&
        /^(fav|read|journal|word|note|test|wrong|review|daily):.+$/.test(
          p[0],
        ) &&
        ["string", "number", "boolean"].includes(typeof p[1]),
    )
  )
    throw Error();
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
          const cur = localStorage[k] || defaults[k];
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
        "记录只保存在本机。密码留空导出明文，设置密码后加密。密码遗失无法恢复。",
        "記錄只儲存在本機。密碼留空匯出明文，設定密碼後加密。密碼遺失無法恢復。",
      ) +
      '</p><input id="pass" type="password" autocomplete="new-password" placeholder="' +
      t("可选密码", "可選密碼") +
      '"/><div class="row">' +
      btn("backup", t("导出备份", "匯出備份")) +
      btn("md", t("导出 Markdown 笔记", "匯出 Markdown 筆記")) +
      '</div><hr><input type="file" id="file" accept=".json"/><label><input type="checkbox" id="replace"/>' +
      t("替换现有记录", "替換現有記錄") +
      '</label><div class="row">' +
      btn("load", t("导入", "匯入")) +
      btn("clear", t("清空记录", "清空記錄")) +
      '</div><output id="msg"></output></div>',
  );
  if (import.meta.env.PROD)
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
      if (k === "motion") document.documentElement.dataset.motion = v;
      else document.documentElement.style.setProperty("--" + k, v);
    });
  for (const [key, value] of rows) {
    const sep = key.indexOf(":");
    const k = key.slice(0, sep),
      i = key.slice(sep + 1);
    if (k === "read") continue;
    const a = document.createElement("section");
    a.className = "panel";
    const g =
        k === "word" || k === "journal" || k === "daily" || k === "test"
          ? undefined
          : book[+i - 1],
      head = document.createElement("a");
    head.className = "link";
    head.textContent =
      (
        {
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
        : g?.name ||
          new Date(+i * (k === "journal" ? 1 : 86400000)).toLocaleDateString());
    if (g) head.href = base + g.url;
    a.append(head);
    if (["note", "daily", "journal"].includes(k)) {
      const p = document.createElement("textarea");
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
        a.remove();
      }
    };
    a.append(remove);
    $("records").append(a);
  }
  choose("findnote", (v) => {
    const q = v.toLowerCase().trim();
    ctx
      .all("#records section")
      .forEach(
        (e) =>
          (e.hidden = !(
            (e.innerText || "") +
            " " +
            (e.querySelector("textarea")?.value || "")
          )
            .toLowerCase()
            .includes(q)),
      );
  });
  function download(text: string, name: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const pass = () => $<HTMLInputElement>("pass").value;
  click("backup", async () => {
    const text = JSON.stringify({ v: 1, rows: await entries() });
    download(pass() ? await protect(text, pass()) : text, "guanxiang.json");
  });
  click("md", async () => {
    const allEntries = await entries<string, string>();
    const sections = allEntries
      .filter(([k]) => /^(note|journal|daily):/.test(k))
      .map(([k, v]) => {
        const sep = k.indexOf(":");
        const type = k.slice(0, sep),
          id = k.slice(sep + 1);
        const heading =
          type === "note"
            ? t("笔记 · ", "筆記 · ") + (book[+id - 1]?.name || id)
            : type === "journal"
              ? t("日记 · ", "日記 · ") + new Date(+id).toLocaleString()
              : t("感悟 · ", "感悟 · ") +
                new Date(+id * 86400000).toLocaleDateString();
        return "## " + heading + "\n\n" + v;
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
      const data = await restore(await file.text(), pass());
      const replace = $<HTMLInputElement>("replace").checked;
      if (
        !confirm(
          replace
            ? t("确认替换全部记录？", "確認替換全部記錄？")
            : t("合并记录？同名将覆盖。", "合併記錄？同名將覆蓋。"),
        )
      )
        return;
      const previous = await entries();
      try {
        if (replace) await ctx.clear();
        await ctx.setMany(data);
      } catch (e) {
        await ctx.setMany(previous);
        throw e;
      }
      location.reload();
    } catch {
      $("msg").textContent = t(
        "文件或密码错误，导入失败",
        "檔案或密碼錯誤，匯入失敗",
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
