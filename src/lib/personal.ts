import type { Context } from "./tools";
export async function profile(
  ctx: Context,
  rows: [string, string | number | boolean][],
) {
  const { t, day, $, click, base } = ctx;
  const values = (k: string) => rows.filter(([key]) => key.startsWith(k + ":"));
  const review=document.querySelector('[data-card-entry="review"]')
  if(review)review.append(" · "+values("cardwrong").length)
  const days = new Set(values("streak").map(([key]) => Number(key.slice(7))));
  let count = 0;
  for (let d = day; days.has(d); d--) count++;
  const read = values("read").length,
    lessons = values("lesson").length,
    chapters = values("chapter").length;
  const badges = [
    lessons && t("初识阴阳", "初識陰陽"),
    lessons >= 8 && t("八卦初通", "八卦初通"),
    read === 64 && t("遍览群卦", "遍覽群卦"),
    chapters >= 10 && t("研精易传", "研精易傳"),
    values("test").length && t("温故知新", "溫故知新"),
    values("journal").length && t("观象知变", "觀象知變"),
  ].filter(Boolean);
  const stats =
    t("连续学习 ", "連續學習 ") +
    count +
    t(" 天 · 课程 ", " 天 · 課程 ") +
    lessons +
    "/12 · " +
    t("十翼 ", "十翼 ") +
    chapters +
    "/10";
  const info = document.createElement("section");
  info.className = "panel";
  info.innerHTML =
    "<h2>" +
    stats +
    "</h2><p>" +
    badges.join("　") +
    '</p><div class="row"><button class="btn" id="achievement">' +
    t("分享成就", "分享成就") +
    '</button><a class="link" href="' +
    base +
    'practice/?wrong=1">' +
    t("复习错题", "複習錯題") +
    " · " +
    (values("wrong").length + values("vocab").length) +
    '</a><a class="link" href="' +
    base +
    'recite/">' +
    t("到期背诵", "到期背誦") +
    " · " +
    values("review").filter(([, v]) => +v <= day).length +
    '</a><button id="words" class="btn">' +
    t("生词复习", "生詞複習") +
    " · " +
    values("word").length +
    '</button></div><output id="wordcard"></output>';
  if (rows.length > 3 && day - Number(localStorage.lastBackup || 0) > 14)
    info.append(
      t(
        "请定期备份，清除浏览器数据会删除本机记录。",
        "請定期備份，清除瀏覽器資料會刪除本機記錄。",
      ),
    );
  $("interactive").prepend(info);
  click("achievement", async () => {
    const { shareCard } = await import("./extras");
    await shareCard(t("学习足迹", "學習足跡"), stats + "　" + badges.join(" "));
  });
  let index = 0;
  click("words", async () => {
    const words = values("word");
    if (!words.length) {
      $("wordcard").textContent = t(
        "请先在百科或原文中添加生词。",
        "請先在百科或原文中添加生詞。",
      );
      return;
    }
    const [key] = words[index++ % words.length];
    const [word, py] = key.slice(5).split(" · ");
    const out = $("wordcard");
    out.textContent = word + "　";
    const answer = document.createElement("button");
    answer.textContent = t("查看读音", "查看讀音");
    answer.onclick = () => {
      answer.textContent = py || word;
      ctx.speak(word);
    };
    out.append(answer);
  });
  const filter = document.createElement("div");
  filter.className = "row";
  filter.innerHTML =
    '<select id="kind" aria-label="类别">' +
    [
      "",
      "fav",
      "mark",
      "note",
      "journal",
      "daily",
      "wrong",
      "review",
      "word",
      "test",
    ]
      .map(
        (k, i) =>
          '<option value="' +
          k +
          '">' +
          (ctx.hant
            ? "全部 收藏 劃線 筆記 日記 感悟 錯題 背誦 生詞 測驗"
            : "全部 收藏 划线 笔记 日记 感悟 错题 背诵 生词 测验"
          ).split(" ")[i] +
          "</option>",
      )
      .join("") +
    "</select><label>" +
    t("日记日期", "日記日期") +
    ' <input type="date" id="dateFilter"></label><select aria-label="日记分类" id="categoryFilter"><option value="">' +
    t("全部日记类别", "全部日記類別") +
    "</option>" +
    (ctx.hant
      ? "隨心起卦 事業 感情 財運 學業 家庭 健康 出行 其他"
      : "随心起卦 事业 感情 财运 学业 家庭 健康 出行 其他"
    )
      .split(" ")
      .map((x) => "<option>" + x + "</option>")
      .join("") +
    "</select>";
  $("findnote").before(filter);
}
