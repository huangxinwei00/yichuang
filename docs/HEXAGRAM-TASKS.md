# 观象 · 六十四卦卦牌开发任务清单

**三批 T01–T25 已实现，T08、T18、T25 的真机与人工验收待补。** 详见[建设记录](PROGRESS.md)。 T01–T25 为执行编号，与产品选择 1–25 不一一对应。每批的最后一项负责验收，开放范围依次为探索、训练、长期学习。开放指本地构建中显示已验收入口，发布与推送另行授权。

## 可直接交给 Codex 的指令

> 在观象仓库按 AGENTS.md 和 docs/HEXAGRAM-TASKS.md 执行第一批 T01–T08。先核对工作区、暂存区和前置证据，保留已有改动。从首个未完成任务开始，按步骤实现、补测、修复，再推进下一项。中途如遇阻塞，继续不依赖该阻塞的范围。不要拿样稿或硬编码数据代替正式实现。每项完成后记录变更文件、测试证据和状态。批末执行两种路径回归，更新 docs/PROGRESS.md 和本清单。未测项明确列出，不自动暂存、提交、推送或部署。

后续执行时将范围换为「第二批 T09–T18」或「第三批 T19–T25」。也可指定单个编号。若前置任务缺失，先核对代码和测试，不能仅凭已勾选推断功能可用。

## 执行约定

- 开始前读 [协作约定](../AGENTS.md)、[总规划](PLAN.md)、[建设记录](PROGRESS.md)、[产品主计划](HEXAGRAM-CARDS.md) 和[技术方案](HEXAGRAM-ENGINEERING.md)。分别核对 git status --short、git diff 与 git diff --cached。以现有代码为起点，文件名均相对仓库根目录，拟新增文件如已有等价实现则复用。
- 第一批参考[导航](HEXAGRAM-NAVIGATION.md)与[偏好](HEXAGRAM-PREFERENCES.md)，第二批核对主计划的复原与复习章节，第三批核对[每日训练](HEXAGRAM-LEARNING.md)与[成长报告](HEXAGRAM-GROWTH.md)。未确认的数字门槛按专项稿作为可调整默认值，集中定义并测试边界。
- 保持 Astro 静态输出和原生 TypeScript。全程共用卦 ID、初爻在前的六位编码、简繁共享记录。资源走 root，内部链接走 base。所有真实数据写入仅发生在用户操作后。自动测试使用独立临时上下文，禁止清空开发者真实书房。
- 每项的「文件」为生产或配置范围，「测试」另列须新增或扩展的测试文件。所有任务都允许按约定更新本清单与建设记录。A 编号对应技术方案第 6 节。表内只在该任务的测试与完成条件满足后勾选，有阻塞则保持未勾选并写明证据。
- 每次执行的交付前验证遵循文末顺序。单元测试可另用 `npm exec -- vitest run tests/unit/card-core.test.ts` 聚焦调试。浏览器测试先构建，再用 `npm run test:e2e -- tests/browser/cards-page.spec.ts` 聚焦调试，按实际文件替换；单项调试不替代交付检查。

## 进度索引

任务按可执行顺序列出。各批内部只要满足该项依赖即可开始。批次不能跳过上批验收。


### 第一批 · 四图探索与推演

- [x] T01 建立数据契约和独立样例（依赖 无）
- [x] T02 统一错综互变算法（依赖 T01）
- [x] T03 生成四图索引（依赖 T01）
- [x] T04 搭建双语静态页和牌面（依赖 T01）
- [x] T05 四图探索与跨图定位（依赖 T03 T04）
- [x] T06 四类演示与自由猜题（依赖 T02 T04）
- [x] T07 接通导航与原处返回（依赖 T05 T06）
- [ ] T08 第一批验收与子路径测试（依赖 T07）。根路径 21 组与子路径 1 组通过。第三批已补 Chrome 原生 200% 缩放自动化及截图。待补真实手机横竖屏、Android 返回与真人读屏。

### 第二批 · 训练、续盘与错题

- [x] T09 定义本机记录与校验器（依赖 T08）
- [x] T10 实现事务与重复提交保护（依赖 T09）
- [x] T11 备份往返与人工选择冲突盘（依赖 T10）
- [x] T12 实现排盘动作与按格计分（依赖 T08 T09）
- [x] T13 建立复习排期与历史重放（依赖 T09）
- [x] T14 接入八张、全盘和四盘续练（依赖 T11 T12 T13）
- [x] T15 实现六类题目与首次判分（依赖 T02 T09 T13）
- [x] T16 接入专项训练和自动沉浸（依赖 T11 T14 T15）
- [x] T17 完成错题本与记录合并（依赖 T13 T16）
- [ ] T18 第二批回归与恢复演练（依赖 T17）。根路径 34 组、子路径 1 组通过，待补 A12 真机与人工证据。

### 第三批 · 长期学习与综合验收

- [x] T19 长期历史、计时与能力统计（依赖 T18）
- [x] T20 生成今日任务与推荐理由（依赖 T19）
- [x] T21 接入今日任务与学习首页（依赖 T20）
- [x] T22 完成反馈、系统主题与布局偏好（依赖 T18）
- [x] T23 计算报告、覆盖与学习路径（依赖 T19 T20）
- [x] T24 书房四视图与跨入口回练（依赖 T21 T22 T23）
- [ ] T25 第三批全量验收与交付记录（依赖 T24）。单元 23 项、根路径浏览器 41 组、子路径专项 1 组通过。待补 A12 设备人工验收。

## 第一批任务

### T01 建立数据契约和独立样例

阶段 1 · 前置 无 · 验收 A01

**文件**　新增 `src/lib/card-types.ts`、`tests/unit/card-fixtures.ts`。参照 `src/lib/book.ts`、`src/pages/[...lang]/book.json.ts`、`docs/DATA.md`。

1. 定义 ID、Bits、Mask、Slot、Layout、Task 和 Attempt 的类型及运行时校验。
2. 构建阶段投影短名、全名、编码和相对路径。固定乾坤屯蒙泰否既济未济样例，期望值人工列出。

**测试**　`tests/unit/card-types.test.ts`。比对两语言全部 64 个 ID、路径和编码。注入重复 ID、前导零丢失、越界槽号，均须拒绝。

**完成标准**　索引可双向查找，显示名不参与判分，底本无改动。

### T02 统一错综互变算法

阶段 1 · 前置 T01 · 验收 A02

**文件**　新增 `src/lib/card-core.ts`。修改 `src/lib/book.ts`、`src/lib/tools.ts`。参照 `src/lib/cast.ts`、`src/components/Reader.astro`。

1. 抽取互、错、综纯函数，保留旧 relations 返回次序。
2. 按动静与阴阳构造 6、7、8、9 调 change，返回目标编码和来源爻位。删除查询页重复公式。

**测试**　`tests/unit/card-core.test.ts`。屯错鼎、综蒙、互剥、初爻动比。用独立逐位异或核对 4096 组，互卦恰有 16 种。既济错综同得未济。

**完成标准**　旧研读、画卦、起卦测试仍过。浏览器算法无底本或 OpenCC 依赖。

### T03 生成四图索引

阶段 2 · 前置 T01 · 验收 A03

**文件**　新增 `src/lib/card-layouts.ts`。参照 `src/lib/na.ts`、`src/lib/cast.ts`。

1. 按技术方案第 2.2 节生成四个位置数组与反查表。
2. 方图固定下行上列。圆图角度独立于槽号。八宫按 palace 的 p 和 order 定位。

**测试**　`tests/unit/card-layouts.test.ts`。逐一反查 256 个位置，屯为 3、30、36、43。验 32 对对径互错、64→1 邻接、八宫归魂和方图四角。

**完成标准**　每图无重无缺，旋转或切区不改变逻辑槽号。

### T04 搭建双语静态页和牌面

阶段 2 · 前置 T01 · 验收 A01 A12

**文件**　新增 `src/components/HexagramCards.astro`、`src/lib/cards.ts`。修改 `src/lib/book.ts`、`src/pages/[...path].astro`、`src/components/Tools.astro`、`src/styles/main.css`。参照 `src/components/Mark.astro`。

1. 注册 cards 静态路由并按需初始化。保留无脚本的 64 牌和研读链接。
2. 实现小牌、带插画的大牌、缺图降级和专用翻面按钮。临时只供直接访问，导航在 T07 接入。

**测试**　`tests/browser/cards-page.spec.ts`。两语言禁 JS 各查 64 链接，阻断插画仍辨六爻。点牌不翻面，键盘翻面后焦点保留。

**完成标准**　仅新增一对页面，原页面不加载卦牌交互包。

### T05 四图探索与跨图定位

阶段 2 · 前置 T03 T04 · 验收 A03 A12

**文件**　修改 `src/components/HexagramCards.astro`、`src/lib/cards.ts`、`src/styles/main.css`。

1. 实现四图排布、上下经分界、行列与方位标识、宫序提示。
2. 手机默认八格，可看总览和缩放全盘。支持方向键、跳段、回正与返回所选牌。

**测试**　`tests/browser/cards-layout.spec.ts`。选屯切四图，连续旋转、缩放、跳段、改屏宽。核对 ID 始终为 3，圆图对面为鼎，无页面横向溢出。

**完成标准**　鼠标、触屏和纯键盘均能定位指定卦，原卦表四种视图不受影响。

### T06 四类演示与自由猜题

阶段 3 · 前置 T02 T04 · 验收 A04 A12

**文件**　新增 `src/lib/card-demo.ts`。修改 `src/lib/cards.ts`、`src/components/HexagramCards.astro`、`src/styles/main.css`。

1. 渲染本卦与结果对照，支持逐步、重播、先猜再揭示、采用结果及重置。
2. 改爻、换牌、切出页面时取消旧回放。减少动画时直接展示每步解释。

**测试**　`tests/browser/cards-demo.spec.ts`。屯取互标出 234、345 两组，切蒙中断旧演示。零动不变，六动同错。自综仍显示爻位对应。

**完成标准**　每步文字、卦画和 T02 结果一致，探索不会写训练成绩。

### T07 接通导航与原处返回

阶段 4 · 前置 T05 T06 · 验收 A05 A12

**文件**　修改 `src/pages/[...path].astro`、`src/components/Reader.astro`、`src/components/Tools.astro`、`src/lib/client.ts`、`src/lib/cards.ts`、`src/lib/search.ts`。

1. 全站每日一卦旁及读易菜单加入口，手机读易高亮。逐卦标题入口、卦表直达探索。
2. 隔离一次性来源与当前 ID，恢复深度、视图、筛选和焦点。保护存储异常，按已完成批次显示入口。

**测试**　`tests/browser/cards-navigation.spec.ts`。遍历 128 个入口，抽查 3 种深度与 5 种模式。从屯改选蒙，分别返回屯、研读蒙。禁存储或过期来源回退，地址无个人状态。

**完成标准**　首页原四入口、搜索、卦表、批注和感悟可用。第一批不显示未实现的训练按钮。

### T08 第一批验收与子路径测试

阶段 10 · 前置 T07 · 验收 A01 A02 A03 A04 A05 A12 A13

**文件**　修改 `scripts/offline.mjs`、`tests/server.ts`、`docs/TESTING.md`、`docs/PROGRESS.md`。参照 `playwright.config.ts`。

1. 把 cards 显式归入离线包 3。测试服务器仅在显式指定前缀时挂载 dist，保留路径越界检查与默认行为。
2. 验证根路径和子路径，检查简繁页面、无脚本与离线。执行文末第一批检查。

**测试**　`tests/browser/cards-release.spec.ts`。在两个部署前缀分别访问简繁 cards，包 0+3 断网可探索，缺包 1 不误跳，补包 1 可返回原文。验证页面、资源及 worker 路径。

**完成标准**　第一批 A01–A05、适用的 A12/A13 有证据，未测项单列。仅标记可交付，不部署。

## 第二批任务

### T09 定义本机记录与校验器

阶段 5a · 前置 T08 · 验收 A08 A11

**文件**　新增 `src/lib/card-records.ts`。修改 `src/lib/card-types.ts`、`src/lib/study.ts`、`docs/DATA.md`。

1. 定义 carddraft、cardrun、cardwrong、cardday 的键和值版本，区分题键、提交标识和日首答。
2. 校验范围、非零变爻、选项、时间、提示、成绩、两区守恒和记录间引用。新增键不流入旧通用列表。

**测试**　`tests/unit/card-records.test.ts`。旧 v1、正常新记录可读。拒绝同盘重复牌、坏掩码、非法标签、已结算轮次仍有草稿等坏档。

**完成标准**　读写共用校验规则，未启用真实训练写入。

### T10 实现事务与重复提交保护

阶段 5a · 前置 T09 · 验收 A08

**文件**　新增 `src/lib/card-store.ts`。修改 `src/lib/card-records.ts`。参照 `src/lib/client.ts`。

1. 用临时数据验证和现有 idb-keyval 互读。按 runId、revision 检查写入。
2. 一个读写事务中查重、存首次结果、更新相关记录并删除已交卷草稿。提交成功后才通知界面。

**测试**　`tests/browser/cards-store.spec.ts`。两标签写同盘，提交中注入失败，重试原标识，再发送迟到写入。预期旧写被拒、中止后无部分写入、仅一份成绩。

**完成标准**　支持失败重试和临时模式，旧写不能复活已交卷盘。测试仅用隔离浏览器上下文。

### T11 备份往返与人工选择冲突盘

阶段 5a · 前置 T10 · 验收 A11

**文件**　修改 `src/lib/study.ts`、`src/lib/card-store.ts`、`src/components/Tools.astro`、`src/styles/main.css`。

1. 为明文与加密备份接入相同校验。预读所有冲突，展示两边排法、已放数、难度和时间，逐盘明确选择本机或备份。
2. 取消不写入，确认前复核修订。连同关联轮次整体保留，禁止拼槽。失败回滚并保留原始备份。

**测试**　`tests/browser/cards-backup.spec.ts`。本机方图 37 张、备份 16 张，分别演练选旧、选新、取消和两盘冲突。另测旧档、坏档、重复合并、替换失败与恢复。

**完成标准**　未选择的冲突不能提交。两种格式均能导出再恢复，旧数据完整。通过后才允许接入真实写入。

### T12 实现排盘动作与按格计分

阶段 5b · 前置 T08 T09 · 验收 A06

**文件**　新增 `src/lib/card-board.ts`。参照 `src/lib/card-layouts.ts`。

1. 实现可注入随机源的洗牌、取放、替换、交换、撤销和八张分区。
2. 完整交卷才逐格判分。撤销不消除受助标记，复盘不重写首次结果。

**测试**　`tests/unit/card-board.test.ts`。四图执行每类操作后验证候选与槽位 ID 守恒。泰否互换 62/64，三牌循环 61/64，八格全对一格受助为独立 7/8。

**完成标准**　无效移动不新增撤销项，八张练习不覆盖全盘草稿。

### T13 建立复习排期与历史重放

阶段 7 · 前置 T09 · 验收 A09 A11

**文件**　新增 `src/lib/card-progress.ts`。修改 `src/lib/card-records.ts`。

1. 抽取本地日序与可控时钟。处理提前、逾期、受助、重错、掌握归档及再错。
2. 按有效提交顺序重建排期，保留首次达成日，区分提前跟练与正式重做。

**测试**　`tests/unit/card-progress.test.ts`。第 0 天错后应为 1、4、11、25、55 天。第 4 天推迟至第 6 天则下次为第 13 天。覆盖午夜、跨年、重复提交和受助不晋级。

**完成标准**　同题同日最多晋级一次，原诵读排期和旧错题保持独立。

### T14 接入八张、全盘和四盘续练

阶段 5b · 前置 T11 T12 T13 · 验收 A06 A08 A12

**文件**　修改 `src/lib/cards.ts`、`src/lib/card-board.ts`、`src/lib/card-store.ts`、`src/components/HexagramCards.astro`、`src/styles/main.css`。

1. 点选、拖柄和键盘映射到共用动作，支持跨区、放弃拖动、回收和重开确认。
2. 每盘写独立快照。交卷事务按错位槽生成复习项，保存成功后清除对应盘。

**测试**　`tests/browser/cards-board.spec.ts`。四盘分别放 37、16、8、2 张，重载切繁体并只重开方图。测第二指、出界、旋转、键盘交换及写入拒绝。

**完成标准**　保存状态可信，四盘独立。交卷前声音、文字、读屏及样式均不提示正误。

### T15 实现六类题目与首次判分

阶段 6 · 前置 T02 T09 T13 · 验收 A02 A07

**文件**　新增 `src/lib/card-practice.ts`。参照 `src/lib/card-core.ts`、`src/lib/card-progress.ts`。

1. 双向识卦、错综互变共用题键。按 ID 去重和混排三个选项，保存顺序及受助状态。
2. 分离未提交题面与判分解释。零动只可演示。

**测试**　`tests/unit/card-practice.test.ts`。遍历 5×64 加 64×63 共 4352 个非复原题键，核对每题恰一个正确项。覆盖自综、错综同果及不同掩码。

**完成标准**　两语言判分一致，换选项顺序不改答案，误选、受助与独立结果互斥。

### T16 接入专项训练和自动沉浸

阶段 6 · 前置 T11 T14 T15 · 验收 A05 A07 A08 A12

**文件**　修改 `src/lib/cards.ts`、`src/lib/learn.ts`、`src/lib/card-store.ts`、`src/components/HexagramCards.astro`、`src/components/Tools.astro`、`src/styles/main.css`。

1. 接单卦、专项、综合和复原训练。正式开练自动沉浸，支持暂停遮题、退出沉浸、退出练习和恢复。
2. 提交后才显示翻牌和演示，末题结算返回来源。共用事务和排期。

**测试**　`tests/browser/cards-practice.spec.ts`。检查 DOM、可访问名称、按钮和返回路径无提前答案。模拟双击、暂停、后台、简繁重入和 Esc，核对只计一次。

**完成标准**　自由探索不强制沉浸，正式练习不覆盖原测验或其他轮次。

### T17 完成错题本与记录合并

阶段 7 · 前置 T13 T16 · 验收 A09 A11

**文件**　修改 `src/lib/learn.ts`、`src/lib/personal.ts`、`src/lib/study.ts`、`src/lib/card-progress.ts`、`src/components/Tools.astro`。

1. 按到期、稍后、掌握及题型筛选，重做原题，提交后显示误选和可清除标签。
2. 备份合并按提交标识去重，重放复习结果。返回恢复筛选、滚动和焦点。

**测试**　`tests/browser/cards-review.spec.ts`。屯取互、初爻动、上爻动与方图第 30 格同时出错，重做一题其余不变。合并同档两次，核对标签、错误次数和原测验记录。

**完成标准**　已掌握后再错可重排。提前练、到期重做和查看答案分别处理。

### T18 第二批回归与恢复演练

阶段 10 · 前置 T17 · 验收 A06 A07 A08 A09 A11 A12 A13

**文件**　修改 `tests/browser/cards-release.spec.ts`、`docs/TESTING.md`、`docs/PROGRESS.md`。

1. 打开已完成的复原、专项和复习入口。用第一批用户数据进入新版，再用新档恢复到干净测试上下文。
2. 复跑第一批与第二批检查，覆盖断网交卷、失败重试和冲突选择。

**测试**　`tests/browser/cards-release.spec.ts`。无网络完成八张及一轮推演，刷新后复习队列一致。关闭存储仍能临时练习，界面不能声称已保存。

**完成标准**　第二批 A06–09、A11 及适用的 A12/A13 通过，第一批无回归。未实现统计入口隐藏。

## 第三批任务

### T19 长期历史、计时与能力统计

阶段 8 · 前置 T18 · 验收 A10 A11 A12

**文件**　新增 `src/lib/card-learning.ts`。修改 `src/lib/card-store.ts`、`src/lib/cards.ts`、`src/lib/card-records.ts`。

1. 保留所有正式轮次，不设 90 天删除任务。分页读取，按题键与日序取首次作答。
2. 可选计时默认关，累计有效前台时间。按相同条件比较个人最佳，统计十项能力，按首次达成派生六枚印章。

**测试**　`tests/unit/card-learning.test.ts`。跨 3 天 5/8 与同日 5/8 分别为优先巩固和待观察。40 秒前台、5 分钟后台、20 秒前台得 60 秒。第 91 天可查首日原记录。

**完成标准**　计时不影响能力，受助或中断不刷新最快全对，同一备份不重复授章。

### T20 生成今日任务与推荐理由

阶段 8 · 前置 T19 · 验收 A09 A10

**文件**　修改 `src/lib/card-learning.ts`、`src/lib/card-progress.ts`、`src/lib/card-store.ts`。

1. 按 4、8、16 题分档，默认 8 题。先到期，再分配薄弱项和拓展。冻结清单并记录理由。
2. 多入口同步完成标识。跨日保留当前题并按提交日归属，剩余到期题不改期。

**测试**　`tests/unit/card-day.test.ts`。首日 8 入门，3 到期且互卦弱时 3+3+2，12 到期取 8 剩 4。无样本不判弱，候选不足不重复凑数。

**完成标准**　固定时钟和随机源可复现。刷新不重抽，缩短目标不能补领成就。

### T21 接入今日任务与学习首页

阶段 8 · 前置 T20 · 验收 A05 A10 A12

**文件**　修改 `src/components/HexagramCards.astro`、`src/components/Tools.astro`、`src/lib/tools.ts`、`src/lib/cards.ts`、`src/styles/main.css`。

1. 首屏按新手、进行中、已提交、已完成、存储受限切换主按钮，展示最近两盘。
2. 每日一卦和学习首页共用任务。保留感悟、原今日一练与加练入口，展示首次结果和下次日期。

**测试**　`tests/browser/cards-daily.spec.ts`。从每日一卦进入第 8 题，暂停续答、结算再返回。验证 6 独立、1 受助、1 错显示 75%，完成 8 题可有 4 题待复习。

**完成标准**　路由切换不丢进度或重复计日。只访问研读页不会完成训练。

### T22 完成反馈、系统主题与布局偏好

阶段 8 · 前置 T18 · 验收 A11 A12

**文件**　新增 `src/lib/card-feedback.ts`。修改 `src/components/Sound.astro`、`src/pages/[...path].astro`、`src/lib/client.ts`、`src/lib/cards.ts`、`src/lib/study.ts`、`src/styles/main.css`。

1. 接入独立音效和短振，均默认关闭。按一次有效动作触发一次，后台停播。
2. 增加可选跟随系统、手动覆盖、自动或紧凑或舒展。保留原纸色和减少动画，导入学习记录不激活设备反馈。

**测试**　`tests/browser/cards-preferences.spec.ts`。模拟拒绝播放、无振动、主题变化、减少动画及 200% 缩放。比较交卷前正确槽与错误槽信号完全相同。

**完成标准**　切换偏好不变题、不重置盘面。重置设备偏好保留成绩。记录真机与模拟测试的差异。

### T23 计算报告、覆盖与学习路径

阶段 9 · 前置 T19 T20 · 验收 A10 A11

**文件**　新增 `src/lib/card-report.ts`。修改 `src/lib/card-learning.ts`。参照 `data/courses.json`。

1. 按截至昨天的相邻完整 7 天和 30 天比较同档样本。计算双向首次达成、累计覆盖与阶段证据。
2. 按成果推荐下一步，不锁阶段。切换报告窗口不改任务。缓存可从全部历史重建。

**测试**　`tests/unit/card-report.test.ts`。两期各达门槛时 3/8→5/8 为提升 25 个百分点。低样本不报趋势。18 双向、12 单向、34 待练合计 64。第 30 天准时复习为 4/5。

**完成标准**　重算和重复导入数字一致，十项分列，无综合排名。

### T24 书房四视图与跨入口回练

阶段 9 · 前置 T21 T22 T23 · 验收 A05 A10 A11 A12

**文件**　修改 `src/components/Tools.astro`、`src/lib/personal.ts`、`src/lib/learn.ts`、`src/lib/cards.ts`、`src/lib/card-report.ts`、`src/styles/main.css`。

1. 书房按需载入成长报告、识卦图、错题本和学习路径。图表配文字和明细，显示六枚印章。
2. 从弱项、卦格和路径进入专项。返回原报告周期和焦点。提供完整历史分页、备份导出及确认清空。

**测试**　`tests/browser/cards-study.spec.ts`。报告→屯取互→复习→返回，昨日报告不变，当日队列更新。跨语言恢复筛选，导出清空再恢复 91 天历史。

**完成标准**　印章与报告可追溯，旧书房记录不变，无远程记录上传。

### T25 第三批全量验收与交付记录

阶段 10 · 前置 T24 · 验收 A01 A02 A03 A04 A05 A06 A07 A08 A09 A10 A11 A12 A13

**文件**　修改 `tests/browser/cards-release.spec.ts`、`docs/TESTING.md`、`docs/DATA.md`、`docs/ARCHITECTURE.md`、`docs/PROGRESS.md`、`docs/PLAN.md`。参照 `scripts/audit.mjs`、`scripts/offline.mjs`。

1. 逐项复核 A01–A13 和三批入口，完成根路径、子路径、离线、旧档及设备回归。
2. 汇总测试结果、缺陷、复现步骤、用户可见变化和未测范围，更新维护文档。

**测试**　`tests/browser/cards-release.spec.ts`。从初访、认屯、推演、排盘、错题、跨日复习到报告完整走通。复测旧功能、无账户、无追踪及两种语言。

**完成标准**　每项均有可核对证据。失败或缺测写明原因，不宣称全部通过，不执行部署。

## 批末验证与交接

在仓库根目录按顺序运行。PowerShell 使用 npm.cmd，其他终端可用 npm。任一步失败须记录、修复并复测，不得用旧 dist 继续验收。

```powershell
npm.cmd run check
npm.cmd run validate:data
npm.cmd test
npm.cmd run build
npm.cmd run test:e2e
```

**子路径补测**在 T08 完成挂载支持后执行。测试服务 tests/server.ts 默认直接映射 dist。显式设置时读取 BASE_PATH，校验前缀后剥离再解析路径，前缀外请求返回 404，保留目录越界保护。使用新建的 cards-release.spec.ts 生成带前缀的请求，不能假定旧测试硬编码的根路径会自动改变。用例必须检查真实响应与挂载后的资源，不能只看命令退出码。

```powershell
$priorBase = $env:BASE_PATH
try {
  $env:BASE_PATH = '/yichung/'
  npm.cmd run build
  if ($LASTEXITCODE -ne 0) { throw '子路径构建失败' }
  npm.cmd run test:e2e -- tests/browser/cards-release.spec.ts
  if ($LASTEXITCODE -ne 0) { throw '子路径验收失败' }
} finally {
  $env:BASE_PATH = $priorBase
}
```

根路径验证前确认当前 BASE_PATH 为空或 /，保留原环境。子路径补测后按原环境重新构建，确保 dist 对应预期路径。根路径用完整浏览器套件，子路径单独标明覆盖范围。仅新增一对页面时预期由 364 页增至 366 页，若基线改变则核对实际路由差异。

| 批次 | 必须复核 | 暂缓项 |
| --- | --- | --- |
| 一 | T01–T08、A01–05、A12 显示与输入、A13 探索离线 | 训练、计时、成绩、报告 |
| 二 | 第一批回归，T09–T18、A06–09、A11、A12 训练与 A13 离线写入 | 每日推荐、完整长期统计、报告 |
| 三 | T19–T25 及 A01–13 全量，含两批升级恢复 | 未通过或未测项目逐条列明 |

**人工检查**覆盖简繁文字与图本、真实手机横竖屏、触控笔或鼠标、纯键盘、读屏、减少动画、200% 缩放、Android 返回、振感与听感、断网重载和缓存升级。按当前批次可见范围记录设备、步骤与实际结果。模拟设备不代替真机。未验证的必测项不计通过。

**每次交接**在建设记录追加下表内容。完成后复核 git diff --check、工作区和暂存区，逐项说明本次修改与原有改动的边界。

| 任务与状态 | 变更文件 | 测试命令、环境及实际结果 | 手动证据与缺陷 | 下一项或阻塞 |
| --- | --- | --- | --- | --- |
| Txx · 通过／失败／未测 | 文件路径 | 用例编号、通过数、失败数、构建前缀 | 设备与复现步骤 | 依赖及处理建议 |
