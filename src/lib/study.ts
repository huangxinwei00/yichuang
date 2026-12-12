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
  const prefs = {
    bodyfont: ["system-ui", "Kai", "SimSun", "sans-serif"],
    width: ["720px", "820px", "980px"],
    leading: ["1.7", "2", "2.4"],
    motion: ["on", "off"],
  };
  render(
    "<h2>已读 " +
      read +
      ' / 64 卦</h2><progress max="64" value="' +
      read +
      '"></progress><p>' +
      (read === 64 ? "遍览群卦" : read ? "初识阴阳" : "从阅读第一卦开始") +
      '</p><div class="panel row">' +
      Object.entries(prefs)
        .map(
          ([k, opts], i) =>
            "<label>" +
            ["字体", "阅读宽度", "行距", "动画"][i] +
            ' <select id="' +
            k +
            '">' +
            opts
              .map(
                (x, j) =>
                  '<option value="' +
                  x +
                  '" ' +
                  (x === localStorage[k] ? "selected" : "") +
                  ">" +
                  [
                    ["系统", "文楷", "宋体", "黑体"],
                    ["窄", "中", "宽"],
                    ["紧凑", "标准", "宽松"],
                    ["开启", "关闭"],
                  ][i][j] +
                  "</option>",
              )
              .join("") +
            "</select></label>",
        )
        .join("") +
      '</div><h2>收藏、笔记与日记</h2><input type="search" id="findnote" placeholder="搜索记录"/><div id="records"></div><div class="panel"><h2>本地备份</h2><p>记录只保存在本机。密码留空导出明文，设置密码后加密。密码遗失无法恢复。</p><input id="pass" type="password" autocomplete="new-password" placeholder="可选密码"/><div class="row">' +
      btn("backup", "导出备份") +
      btn("md", "导出 Markdown 笔记") +
      '</div><hr><input type="file" id="file" accept=".json"/><label><input type="checkbox" id="replace"/>替换现有记录</label><div class="row">' +
      btn("load", "导入") +
      btn("clear", "清空记录") +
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
    });
  for (const [key, value] of rows) {
    const [k, i] = key.split(":");
    if (k === "read") continue;
    const a = document.createElement("section");
    a.className = "panel";
    const g = book[+i - 1],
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
          daily: "感悟",
          test: "自测",
          review: "背诵",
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
  choose("findnote", (v) =>
    ctx
      .all("#records section")
      .forEach(
        (e) =>
          (e.hidden = !(
            e.innerText + e.querySelector("textarea")?.value
          ).includes(v)),
      ),
  );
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
  click("md", async () =>
    download(
      (await entries<string, string>())
        .filter(([k]) => k.startsWith("note:"))
        .map(([k, v]) => "## " + book[+k.split(":")[1] - 1]?.name + "\n\n" + v)
        .join("\n\n"),
      "notes.md",
    ),
  );
  click("load", async () => {
    try {
      const data = await restore(
        await $<HTMLInputElement>("file").files![0].text(),
        pass(),
      );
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
