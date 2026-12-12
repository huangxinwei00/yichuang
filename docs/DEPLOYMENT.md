# 发布
默认构建 `npm run build`，复制 dist 内的完整目录至支持目录索引的静态主机。不要将仓库、.local 或用户备份上传。
部署至子目录时先设置环境变量 BASE_PATH，例如 /yichung/。正式域名使用 SITE_URL，例如 https://example.org，随后重新构建。仅配置域名后才写 canonical 与 sitemap。
HTTPS 或 localhost 下启用 service worker。预览检查新旧版本切换、站点根和子目录、简繁链接、硬刷新及离线包。正式平台未指定，当前不自动发布。
