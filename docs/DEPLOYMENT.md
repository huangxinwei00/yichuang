# 发布
默认构建 `npm run build`，复制 dist 内的完整目录至支持目录索引的静态主机。不要将仓库、.local 或用户备份上传。
部署至子目录时先设置环境变量 BASE_PATH，例如 /yichung/。正式域名使用 SITE_URL，例如 https://example.org，随后重新构建。仅配置域名后才写 canonical 与 sitemap。
HTTPS 或 localhost 下启用 service worker。预览检查新旧版本切换、站点根和子目录、简繁链接、硬刷新及离线包。正式平台未指定，当前不自动发布。

## Android 离线安装包

Windows 使用 JDK 21、Android SDK Platform 36、Build Tools 36.0.0 和 Python 3。配置 JAVA_HOME 与 ANDROID_HOME，根路径运行 npm run build 后执行 python android/build.py。输出 .local/apk/guanxiang-1.0.0.apk，仅分发 APK。首次构建会创建独立的 reader.p12 和 signing.pass，请将两者分别安全备份，不提交、不随应用分发。升级时沿用原签名并递增 AndroidManifest.xml 的 versionCode，保持包名与内置站点来源不变。

最低 Android 8.0，需使用较新的 Android System WebView。无网络权限，静态文件由应用本地响应，外部文献链接通过系统浏览器打开。浏览器与应用存储隔离，通过书房的 JSON 备份迁移。导出由系统文件选择器处理，分享图省略未绑定公开域名的二维码。卸载会清除应用内记录。
