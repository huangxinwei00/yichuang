# 静态构建
Astro catch-all 路由根据 src/lib/book.ts 枚举语言与内容，middleware.ts 只在生成 HTML 时处理中文文本。域名与路径从环境读取，外链保留原始 URL。book.json 为本地交互提供按语言裁剪的卦数据。
Reader 与 Tools 输出静态内容。client.ts 处理通用事件，需要时加载 tools、study 和 extras。个人记录用 idb-keyval。打包后 audit 查路径，offline 根据产物哈希生成资源清单与 worker。
浏览器不调用 AI 或业务服务器。字体和插画随站部署。更新缓存版本时旧包会被清理，用户需在新版重新下载。
