# 静态构建
Astro catch-all 路由根据 src/lib/book.ts 枚举语言与内容，middleware.ts 只在生成 HTML 时处理中文文本。域名与路径从环境读取，外链保留原始 URL。book.json 为本地交互提供按语言裁剪的卦数据。
Reader 与 Tools 输出静态内容。client.ts 处理通用事件，需要时加载 tools、study 和 extras。个人记录用 idb-keyval。打包后 audit 查路径，offline 根据产物哈希生成资源清单与 worker。
浏览器不调用 AI 或业务服务器。字体和插画随站部署。更新缓存版本时旧包会被清理，用户需在新版重新下载。

离线清单固定编号 0 至 6，依次为核心、卦辞与译注、十翼、教程与工具、标准图、音频、省流图。插画包各自独立，断网时对同名图的两种尺寸互相回退。离线面板按实际缓存项数判断部分下载，续传只请求缺失项。缓存版本由文件内容、清单与 worker 脚本共同决定。

## 卦牌长期学习

- 卦牌页与每日一卦共用 card-home，书房按需加载 card-study。简繁沿用站内前缀，跨页练习通过 sessionStorage 暂存来源、筛选、位置与焦点，答题数据不写入 URL。
- card-training 管理冻结题目、前台计时和反馈。card-store 在同一 IndexedDB 事务里核对修订并写入，card-records 负责校验与重建。card-learning 和 card-report 从本机历史计算任务、十项能力、里程碑和完整周期趋势。完整历史每页读取 12 轮明细，重算仍需扫描历史。
- 复用核心包 0 与教程工具包 3，包含两种语言的卦牌页、练习和书房所需资源。补装包 1 后可离线研读原文。card-feedback 使用本机短音和可选振动，无音频下载依赖。worker 按构建版本清旧缓存，保留 IndexedDB 记录。
