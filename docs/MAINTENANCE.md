# 维护步骤
1. 安装锁定依赖。常规修改无需抓取外网或安装 Python。
2. 在 data 中按同一卦序维护译注。新增卦样板参考 readings.json 前两行；配套修改 Reader、Tools 中展示范围及校验数量。正文修订保留旧句标识。
3. 重取底本时把各篇繁体页面按篇名存为 .local/乾.html 等。安装 BeautifulSoup4 后执行 python scripts/import.py。仅在所有篇目通过结构校验后写出；逐条审核差异。
4. 字体更新把 LXGWWenKai-Regular.ttf 存为 .local/kai.ttf，核查 OFL。构建后用 Python fontTools 运行 python scripts/subset.py，再构建一次。
5. 依照 TESTING.md 检查并在 PROGRESS.md 记录。个人数据存在浏览器内，变更站点域名前提醒用户导出。
