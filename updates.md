# 更新日志（Updates）

本文件记录「北科大图书馆选座」每个版本的变更、修复内容与验证结果。
当前工作目录始终是最新版本；历史版本以 `北科大图书馆选座_vX.Y` 文件夹形式备份在同级目录。
备份只包含程序与文档，**不含 auth.json 登录凭证**，也不含 __pycache__ 缓存。

## v2.4.4 — 2026-12-05（包版本 2.4.4）

### 版本与范围

- 根目录及 `shared`、`core`、`web`、`shell-electron` 四个子包版本统一升级为 **2.4.4**；信息页版本常量改为 `v2.4.4`。
- 仓库新增 MIT 许可证，README 与软件信息页同步说明；未改动业务逻辑。

### 新增与调整

- **LICENSE**：根目录新增 MIT 许可证全文，版权声明为 `Copyright (c) 2026 Brocat2000`。
- **README**：许可证章节由「未附许可证，默认保留所有权利」改为 MIT 说明，写明允许的使用范围、保留版权与许可声明的义务、免责条款。
- **信息页**：「开源许可」标签首句增加「本项目自身以 MIT 许可证开源，全文见仓库根目录 LICENSE」，并提示复用代码需保留声明。
- 更新日志页新增 v2.4.4 条目。

### 验证结果

- 全工作区类型检查通过；shared 23、core 35、web 14、shell-electron 7，**共 79 项测试通过**。
- 全量构建通过；`LICENSE`、`README.md`、`infoContent.ts` 与五个 `package.json` 已同步到 `EasyLibrary-v2.4-GitHub`。

### 口径说明

- MIT 为宽松许可，允许使用、修改、分发与再许可，不限制使用场景。v2.4.3 中的「禁止以源码制作抢座脚本」属于项目倡导的社区规范，不构成 MIT 之外的附加法律条款。
- 若后续需要法律层面的用途限制，应改用带附加条款的自定义许可，但那将不再是标准 MIT。

## v2.4.3 — 2026-12-05（包版本 2.4.3）

### 版本与范围

- 根目录及 `shared`、`core`、`web`、`shell-electron` 四个子包版本统一升级为 **2.4.3**；信息页版本常量改为 `v2.4.3`。
- 仅补充项目声明与文档口径，未改动任何业务逻辑与打包配置。

### 新增与调整

- **软件信息页**：简介之后新增“项目初衷”，非官方声明之后新增“使用约定”，写明「访问频率与正常人类一致」、「禁止以本项目源码制作自动化抢座/占座脚本」、「凭证隔日过期本身不支持此类操作」。
- **README**：新增“项目初衷”“使用约定”两节，措辞与信息页一致；功能描述中的“定时抢座”统一为“定时选座”，并补充“定时选座为一次性预约、不做高频轮询、不批量占座”的边界说明。
- **README 更正**：软件信息页条目由“五个标签”更新为六个标签（含 Android版）。
- 更新日志页新增 v2.4.3 条目。

### 验证结果

- 全工作区类型检查通过；shared 23、core 35、web 14、shell-electron 7，**共 79 项测试通过**。
- 全量构建通过；信息页文案与 README 已同步到 `EasyLibrary-v2.4-GitHub`。

## v2.4.2 — 2026-12-05（包版本 2.4.2）

### 版本与范围

- 根目录及 `shared`、`core`、`web`、`shell-electron` 四个子包版本统一升级为 **2.4.2**；信息页版本常量改为 `v2.4.2`。
- 仅调整信息页展示，未改动业务逻辑、打包配置与更新机制。

### 新增与优化

- **项目主页链接**：软件信息页在“非官方声明”之后新增“项目主页”段落，展示 `https://github.com/Brocat2000/EasyLibrary`。
- **网址可点击**：信息页正文渲染改为「先转义、再识别链接」，正文中的 http(s) 地址会渲染成可点击链接并在系统浏览器打开；自定义文案的转义安全性不变。
- 更新日志页新增 v2.4.2 条目，并记录自动更新已实测通过。

### 验证结果

- **自动更新端到端验收通过**：2.4.0 安装版客户端经内置更新升级到 2.4.1 成功（检查 → 下载 → 重启安装）。
- v2.4.1 发布链路：run `47489039704` 成功，Release 资产含 Setup、portable、blockmap 与 `latest.yml`。
- 全工作区类型检查通过；shared 23、core 35、web 14（新增“软件信息页展示项目主页链接”一条）、shell-electron 7，**共 79 项测试通过**。
- 全量构建通过，`packages/web/dist` 产物已确认包含 GitHub 地址、`v2.4.2` 与链接渲染逻辑。

## v2.4.1 — 2026-12-05（包版本 2.4.1）

### 版本与范围

- 根目录及 `shared`、`core`、`web`、`shell-electron` 四个子包版本统一升级为 **2.4.1**；信息页版本常量改为 `v2.4.1`。
- 仅调整信息页内容与文案，未改动选座、预约、登录、定时任务和自动更新的逻辑。

### 新增功能

- **Android版标签**：软件信息页新增“Android版”标签页，正文为“正在开发中”，并说明开发完成后会在此提供下载方式与安装说明。
- 标签顺序调整为：软件信息 / 使用指南 / Android版 / 隐私与数据 / 开源许可 / 更新日志。
- 更新日志页新增 v2.4.1 条目；“已知限制”中 Android 一行改为指向“Android版”标签。

### 验证结果

- 全工作区类型检查通过；shared 23、core 35、web 13、shell-electron 7，**共 78 项测试通过**（`infoContent` 测试按 `INFO_TAB_ORDER` 遍历，新标签自动纳入校验）。
- 全量构建通过，`packages/web/dist` 正常产出。

### 发布链路

- 仓库 `Brocat2000/EasyLibrary` 首次跑通 Actions：tag `v2.4.0` 触发 run `47483816400` 成功，Release 含 Setup、portable、blockmap 与 `latest.yml`。
- 踩坑记录：仓库对象格式必须是 **SHA-1**。若建库时选了 SHA-256，runner 上的 Git 只支持 SHA-1，`actions/checkout` 会持续报 `couldn't find remote ref <sha>`，与本项目代码无关；解决办法是重建 SHA-1 仓库并重新 `git init`。
- `actions/checkout` 在 tag 事件下显式指定 `ref: ${{ github.ref }}`，避免按原始 commit SHA 抓取。

## v2.4 — 2026-12-04（包版本 2.4.0，M5 全部完成）

### 版本与范围

- 根目录及 `shared`、`core`、`web`、`shell-electron` 四个子包版本统一升级为 **2.4.0**；信息页版本常量改为 `v2.4.0`。
- 本版本汇总 M5 全部内容：预约时间规则与闭馆提示、平面图对称点位校准、楼层插座统计与高亮、品牌资源替换、界面美化、软件信息页、GitHub Releases 自动更新。
- 未改动选座、预约、登录、定时任务的业务逻辑；M4 已验收行为保持不变。

### 新增功能

- **预约时间规则**：统一 07:00–22:15，最短 30 分钟；结束时间默认 22:15。
- **闭馆提示**：`[22:15,24:00) ∪ [00:00,06:00)` 显示提示，可通过设置永久关闭。
- **平面图点位**：按同桌四座统一锚点补偿（X=10.5、Y=5.5），1193 个座位中心与桌位对齐。
- **楼层插座统计**：显示“其中 X 个带插座”，X 按当前房间、日期、时段内可约且带插座座位实时计算，X>0 才高亮。
- **品牌资源**：替换应用图标、开屏图、favicon 与安装包图标。
- **界面美化**：薄荷青设计体系，统一控件、楼层条、窗格、平面图与弹窗样式。
- **软件信息页**：软件信息、使用指南、隐私与数据、开源许可、更新日志五个标签，文案支持本机覆盖。
- **自动更新**：安装版通过 GitHub Releases 检查更新，确认后下载，下载完成再确认重启安装。

### 自动更新架构

- 依赖 `electron-updater@6.8.11`，shared 定义 `UpdateState`，preload 暴露检查、下载、安装、读取状态和订阅状态五类能力。
- 主进程状态机覆盖 `idle/checking/available/not-available/downloading/downloaded/unsupported/error`；`autoDownload=false`，检查中不重复检查，仅 `available` 可下载、仅 `downloaded` 可安装。
- 开发版提示“开发环境不检查更新，请使用打包后的安装版验证”，按钮禁用。
- portable 版通过 `PORTABLE_EXECUTABLE_DIR`/`PORTABLE_EXECUTABLE_FILE` 识别，提示手动下载，按钮禁用。
- 404、401/403、网络错误均转换为简洁中文提示；electron-updater 自身日志经统一脱敏通道写入 `main.log`，不出现 HTTP 头和 Cookie。
- Chromium 网络错误码（`ERR_CONNECTION_RESET`、`ERR_CONNECTION_TIMED_OUT`、`ERR_NAME_NOT_RESOLVED`、证书错误等）统一映射为“网络连接失败，请检查网络或 GitHub 访问情况后重试”，不再向界面显示英文错误码。

### 发布链路

- `electron-builder.yml` 使用 GitHub provider；`owner` 仍为占位 `your-github-username`，发布前必须替换为真实用户名或组织名。
- NSIS 文件名固定 `EasyLibrary-Setup-${version}.exe`，portable 为 `EasyLibrary-portable-${version}.exe`，与 `latest.yml` 引用一致。
- `.github/workflows/release.yml`：推送 `v*` tag 后校验五个包版本与 tag 一致，执行类型检查、全部测试、构建、打包并上传 Release 资产。
- 发布使用内置 `GITHUB_TOKEN`（`contents: write`），客户端不保存 token，按公开仓库与正式 Release 设计。

### 验证结果

- 全工作区类型检查通过；shared 23、core 35、web 13、shell-electron 7，**共 78 项测试通过**。
- 全量构建通过，NSIS 与 portable 打包通过；`latest.yml`、安装包、blockmap 文件名与 SHA512 一致。
- 安装版真实访问 GitHub：404 与网络失败均转为可重试提示，日志无敏感头信息；portable 不发起更新检查。
- 开源许可已按各依赖 `package.json` 的 `license` 字段核对（TypeScript 为 Apache-2.0，其余为 MIT）。
- 最终实包（2.4.0）以隔离数据目录启动复核：信息页显示 `v2.4.0`，五个标签与 10 项开源许可正常；更新检查失败时提示为中文，`main.log` 中无 Headers、Cookie、token 或 URL。
- 可提交源码目录经独立 `pnpm install --frozen-lockfile` 后，类型检查、78 项测试与全量构建全部通过。

### 已知限制

- 无代码签名证书，Windows 可能提示“未知发布者”；不影响 `latest.yml` 的 SHA512 校验。
- 免安装版不参与自动更新，需手动下载。
- 真实“旧正式版升级新正式版”仍需用户在真实仓库发布两个递增版本后验证。
- 首个带更新能力的 NSIS 版本必须手动安装一次。

### 发布源码

- 可提交源码整理在 `D:\Projects\EasyLibary\EasyLibrary-v2.4-GitHub`，不含 `node_modules`、`out`、`dist`、`release`、日志、数据库与登录凭证。

---

## v2.4 阶段记录 — GitHub Releases 自动更新（2026-12-04）

### 实现范围

- 新增 `electron-updater@6.8.11`，主进程统一维护 `idle/checking/available/not-available/downloading/downloaded/unsupported/error` 状态。
- NSIS 安装版启动后只检查、不自动下载；用户在“软件信息 → 软件更新”中确认下载，下载完成后再次确认重启安装。
- 主进程防止重复检查/下载，仅允许 `available` 状态下载、`downloaded` 状态安装；开发版和 portable 免安装版不连接更新服务。
- 新增 shared 更新模型、`ElectronBridge.updater` 契约、preload IPC 桥和 Web 更新面板；浏览器形态移除更新面板。
- GitHub 原始 404/权限/网络错误转换为简洁提示；electron-updater 自身日志也经过同一脱敏通道，不向界面或 `main.log` 透出 HTTP 头和 Cookie。

### 发布配置

- `electron-builder.yml` 新增 GitHub provider，当前 `owner: your-github-username` 为待替换占位，真实发布前必须修改。
- NSIS 发布文件统一为 `EasyLibrary-Setup-${version}.exe`，与 `latest.yml` 的 `url/path` 完全一致；portable 继续随 Release 提供，但只支持手动更新。
- 新增 `.github/workflows/release.yml`：推送 `v*` tag 后安装依赖，检查五个 package 版本一致且与 tag 匹配，执行类型检查、全部测试、构建和打包，再上传 `latest.yml`、EXE 与 blockmap。
- 发布使用 Actions 自带的 `GITHUB_TOKEN` 和 `contents: write`，客户端不保存 GitHub token；当前方案按公开仓库和正式 Release 设计。
- `.gitignore` 排除 `auth.json`、`credential.enc`、数据库及 `-shm/-wal`、日志、依赖、打包目录和临时 tgz；文档中的真实姓名已移除。

### 验证结论

- 全工作区类型检查通过；shared 23、core 35、web 13、shell-electron 7，共 **78 项测试通过**。
- 更新测试覆盖发现版本、确认下载、重启安装、无新版、重复检查、开发版、portable，以及 404 界面/日志脱敏。
- NSIS 与 portable 完整打包通过；`app-update.yml`、`latest.yml`、EXE 和 blockmap 均生成，版本、文件名、安装包大小和 SHA512 自动断言通过。
- 隔离数据启动安装版，真实访问 GitHub 后能将 404/网络失败转为可重试错误；最新日志无 HTTP 头和 Cookie。portable 显示手动下载提示，日志中无 `Checking for update`。
- **尚未使用真实用户仓库执行两个正式版本之间的端到端升级**。需先配置 owner/repo、发布首个带更新器的 NSIS 版本，再发布更高版本验证。

### 用户侧待办

1. 安装 Git，创建公开 GitHub 仓库；将 `publish.owner` 改为真实用户名/组织名，必要时修改 `repo`。
2. M5.5 统一升级五个 package 和信息页版本，检查 `git status` 不含凭证、数据库或日志后提交并推送。
3. 推送与程序版本一致的 tag，由 Actions 自动创建正式 Release；首个带更新器的 NSIS 安装版需手动安装一次。
4. 后续发布更高版本，在安装版“软件信息 → 软件更新”中完成“检查 → 下载 → 重启安装”验收。

---



## v2.4 阶段记录 — M5.4 界面美化（2026-12-04 已完成）

> 本阶段仅调整视觉样式，不改变业务逻辑；五个 package.json 仍为 2.3.0。打包、实包图标最终核验与 v2.4 统一备份留待 M5.5。

### 薄荷青设计体系

- 新增完整品牌色阶，主色固定为 `#52D0BB`（RGB 82,208,187），并补充 50/100/200/300/600/700/800/900 等同色系 token。
- 因 `#52D0BB` 白字对比度不足，主按钮和重要文字使用 `#177A6D`，按压态使用 `#145F57`；主色本身用于选中态、焦点环、图表和品牌强调。
- 页面背景改为带青调的 `#F4F8F7`，卡片统一白底、14px 圆角、柔和阴影；边框和中性文字统一为青调灰色。
- 旧蓝色、旧青色、旧绿色和旧琥珀色变量全部收敛到新 token，保留旧变量名作为兼容别名，避免影响现有视图代码。

### 组件与状态样式

- 顶部栏、控制面板、统计卡片、我的预约和房间卡片统一轻阴影与圆角；用户胶囊、链接、选中分段控件和统计数字均改为薄荷青体系。
- 日期选中项使用主色 `#52D0BB` 搭配深青文字；分段控件选中项使用浅青底和深青文字；输入框聚焦时显示青绿色焦点环。
- 座位卡、收藏卡统一四种状态：空闲为浅薄荷青、正在使用为暖橙、已预约为蓝色虚线、不可选为灰色；平面图点位使用同一状态口径。
- 窗格视图楼层条恢复“其中 X 个带插座”文本；X 由 `summarizeRoomSeats()` 按当前房间、日期、时段内可约且 `plug_tags.plug=1` 实时计算，X>0 时使用柔和薄荷青高亮。
- 收藏区取消旧黄色底色，排名徽章改为深青；插座闪电标识改为青绿色；弹窗、菜单、tooltip 和 Toast 统一圆角、阴影和青调遮罩。
- 未改变 M5.2 的点位坐标、点击热区、M5.1 时间规则、M5.3 品牌资源或任何业务数据结构。

### 验证结果

- 全 workspace `pnpm -r typecheck` 通过；Web 生产构建通过。
- shared **4 个测试文件、23 项测试通过**；core **6 个测试文件、35 项测试通过**。
- CDP computed style 复核：主色为 `#52d0bb`，主按钮深色为 `#177a6d`，页面背景、顶部阴影、日期选中态和分段选中态均符合方案。
- 真实 DOM 复核：X>0 的楼层条文本如“该时段可约 7 / 134，其中 2 个带插座”，类名包含 `room-head-plug`，背景为 `rgb(240,251,248)`；X=0 的楼层条保留“其中 0 个带插座”但不高亮。
- 通过临时 DOM 复核座位卡、平面图点位和收藏卡四种状态的背景、边框、虚线样式及不可选光标，结果与设计 token 一致。
- Headless 浏览器完成主页面和插座高亮样式截图验证；日期、时段、座位数据或插座标注变化后，窗格重新渲染并重新计算，不保留上一次统计结果。

---

## v2.4 阶段记录 — M5.4 补充：软件信息页（2026-12-04 已完成）

> 本功能在 M5.5 前插入，不升级版本号；当前开发态仍显示 `v2.3.0（M5 开发中）`，M5.5 完成版本升级后再显示 v2.4.0。

### 页面结构

- 底部页脚改为精简说明，展示数据来源、当前开发版本、“软件信息”入口，并保留“原始数据”调试入口。
- 新增信息弹窗，包含五个标签：软件信息、使用指南、隐私与数据、开源许可、更新日志。
- 弹窗使用现有白底卡片、14px 圆角、柔和阴影和薄荷青选中态；内容区域内部滚动，不撑开主页面。
- 开源许可标签展示直接依赖的项目、用途、许可证和官方链接；许可证当前保留“待 M5.5 核对”，M5.5 再从依赖包元数据统一核验。

### 文案调整入口

- 新增设置键 `info_copy_overrides`，以 JSON 字符串保存页脚和各标签的自定义文案。
- 信息弹窗内提供“调整文案”入口，可编辑页脚说明、当前标签名称、标题和正文。
- 支持“恢复当前标签默认”和“恢复全部默认”；保存后刷新和重启仍然生效。
- 默认文案集中维护在 `infoContent.ts`，非法 JSON 或无效字段自动回退到默认口径。

### 验证结果

- 全 workspace `pnpm -r typecheck` 通过；Web 生产构建通过。
- `pnpm -r test` 通过：shared 23 项、core 35 项、web 3 项测试全部通过。
- CDP 复核页脚、弹窗、标签选中态、版本说明、编辑字段、临时保存、恢复默认和取消编辑流程均正常；恢复后数据库中 `info_copy_overrides` 无残留记录。
- 本轮仅新增本地信息页和文案配置，未修改预约业务逻辑，未创建真实预约、取消或定时任务。

---

## v2.4 阶段记录 — M5.3 极简品牌图标与开屏替换（2026-12-03 已完成）

> 本阶段仅替换品牌资源与顶部品牌区域，不升包版本；五个 package.json 仍为 2.3.0。打包、安装包图标最终核验与 v2.4 统一备份留待 M5.5。

### 资源替换

- 方形极简 E+书本源图（1536×1536，透明 PNG）等比缩小为 256×256，写入 `web/public/icon.png` 与 `shell-electron/resources/logo.png`，并重新生成 Windows `resources/icon.ico`。
- 横版 EasyLibrary 品牌源图（2660×886，透明 PNG）写入 `web/public/brand.png` 与 `shell-electron/resources/splash.png`；`splash.html` 继续引用 `splash.png`，3 秒最短开屏逻辑保持不变。
- `web/index.html` 的 favicon 改为 `/icon.png`；顶部旧的小图标、标题和副标题替换为单独的 `/brand.png` 图片。
- `style.css` 中 `.brand-logo` 固定宽度 210px、高度自适应，按源图比例实际渲染约 210×70；移除旧 `.logo`、`h1` 和 `.sub` 样式。
- 删除不再被源码引用的旧 `web/public/logo.png`，避免构建产物保留旧品牌；生产构建后的 `dist` 仅包含新 `icon.png` 与 `brand.png`。

### 验证结果

- 全 workspace `pnpm -r typecheck` 通过；`@easylibary/web` 生产构建通过；shared 23 项、core 34 项既有测试全部通过。
- CDP 真机 DOM 复核：顶部图片 `complete=true`，自然尺寸 2660×886，渲染尺寸 210×69.9375，favicon 为 `/icon.png`。
- 按 540×300 开屏窗口尺寸渲染 `splash.html`，横版品牌图清晰、等比、无拉伸或裁切；白底与现有 splash 窗口一致。
- Electron 已使用 `EASYLIBARY_DB` 指向 m52 隔离库重启，真实登录态可正常展示；本轮未创建真实预约、取消或定时任务，未修改真实 seats.db。
- `electron-builder.yml` 已确认 Windows 图标使用新 `resources/icon.ico`，extraResources 包含新 `splash.png` 与 `logo.png`；NSIS/portable 的最终实包图标核验按计划在 M5.5 执行。

---

## v2.4 阶段记录 — M5.2 平面图格点与楼层插座统计（2026-12-03 对称点位校准后完成）

> 本阶段仅完成 M5.2，不升包版本；五个 package.json 仍为 2.3.0。打包与 v2.4 统一备份留待 M5.5。

### 格点对齐与可测试性

- 复核公共坐标链路：座位原始 `coordinate` 百分比经 `parseCoordinate()` 解析，平面图覆盖层与背景图使用相同 `min-width`、百分比定位和缩放规则；`.plan-seat` 继续使用 `transform: translate(-50%, -50%)`，保证**视觉中心与点击热区中心都落在 coordinate 点**，不采用逐座位硬编码坐标。
- 为每个格点补充 `data-dev-id` 与 `data-plug`，不改变视觉样式，便于真机回归时独立审计座位、状态和插座标注，避免只信任汇总函数。
- 真机检查 10 个房间、1193 个格点：格点中心与坐标换算点的最大偏差为 **0.018px**，无重复坐标、无越界点；图西楼一楼南区格点视觉上位于对应桌子矩形边缘。
- 改变时段后重新加载，格点仍按百分比随背景图同步移动；窗格/平面图切换不改变座位编号与状态绑定。
- 根据新参考图新增共享纯函数 `normalizePlanPoints()`：按座位名末尾编号识别四人桌，同一桌的四个点在自然像素坐标下收敛为左右各两个、上下对称的规则矩形。
- 根据四张实机反馈图撤销全局行列吸附及纯几何猜测分组：相邻桌组独立校准，编号不明确或不完整的座位不强行归组，避免跨桌误吸附。
- 原始 `coordinate` 按旧版座位块锚点统一补偿自然像素 X=10.5、Y=5.5，再由现有 `translate(-50%, -50%)` 居中；补偿量全局一致，不含逐房间或逐座位坐标硬编码。
- 坐标识别采用 10px 一维容差聚类，并要求四个点恰好形成 2 个 x 簇、2 个 y 簇，拒绝同一行 3×1 等不规则组合；未形成可靠四人桌的座位保留原始坐标，不做逐座位硬编码。
- 配色、图标语义和座位状态样式保持原样；本次只修正展示坐标，不改变 `devId`、插座标注、点击热区或预约逻辑。

### 楼层条可约带插座统计

- 新增 core 纯函数 `summarizeRoomSeats()`：基于与主界面相同的 `analyze()` 口径统计 `total/freeCount/freePlugCount`。
- `freePlugCount` 严格定义为当前房间、当前日期与目标时段内**可约座位且 `plug_tags.plug=1`** 的数量；房间总插座数、历史标注总数和不可约座位均不计入。
- 楼层条文本统一为 `该时段可约 freeCount / total，其中 freePlugCount 个带插座`。
- `freePlugCount > 0` 时楼层条添加柔和青色背景、青色边框和青色文字；`freePlugCount = 0` 时保留文本但不高亮。日期、时段、座位数据或插座标注变化后，随渲染同步刷新。

### 真机验证结果

- 全 workspace `pnpm -r typecheck` 通过。
- core：**6 个测试文件、34 项测试通过**；新增 `roomStats` 3 项测试。
- shared：**4 个测试文件、23 项测试通过**；`planLayout` 6 项测试覆盖同桌 2×2、异常组保留、禁止几何猜测、禁止跨桌吸附和统一锚点补偿。
- 真实 plugmap 数据经生产函数复核：10 个房间、1193 个座位，输出无重复坐标；同桌抖动修正最大 **4.45px**，统一锚点补偿单独计算，不与校准量混写。
- 实机复核用户反馈的一楼南区、一楼北区、二楼南区、三楼南区四张平面图；全量 10 个房间的背景与覆盖层尺寸一致，横纵等比缩放，格点中心与点击热区中心最大偏差 **0.017px**。
- 当前接口登录态已返回 `code=300`，真实接口全量回归需重新登录；本轮未创建真实预约、取消或定时任务，未修改真实 seats.db。
- 实测统计：图西楼一楼南区 0/134（0）、一楼北区 5/122（0）、二楼南区 31/164（4）、二楼北区 5/171（2）、三楼南区 36/179（2）、三楼北区 9/115（1）、三楼中厅 4/64（0）、图东楼三楼301 2/56（0）、四楼南区 15/124（1）、四楼中厅 9/64（0）。
- 高亮样式经 computed style 验证：高亮项背景为 `rgb(229,250,251)`、边框为 `rgb(143,217,224)`、文字为 `rgb(0,151,167)`；非高亮项无青色背景。
- 手动将时段改为 20:00–22:15 并刷新，楼层条数量和高亮同步更新；随后重新加载恢复默认。未创建真实预约、取消或定时任务，未修改真实 seats.db。

---

## v2.4 阶段记录 — M5.1 时间规则与闭馆提示（2026-12-03 已完成）

> 本阶段仅完成 M5.1，不提前升包版本；五个 package.json 仍为 2.3.0。NSIS/portable 总打包、全量回归与 v2.4 统一备份留待 M5.5。

### 统一预约时间规则

- `core/domain/validateWindow.ts` 统一校验：有效日期、开始早于结束、不跨天、开始/结束均位于 **07:00–22:15**、最短 30 分钟、最长 930 分钟、5 分钟步进。新增 `invalid`、`cross_day`、`outside_open` 原因；一键选座与 Web 提交前校验共用该实现，不再只依赖 HTML 控件。
- 主界面 `defaultWindow()` 的结束时间固定为 **22:15**；开始时间沿用当前时间 +5 分钟并向上取整，临近闭馆最多收敛到 21:45，保证默认窗口仍满足最短 30 分钟。
- 主界面、平面图预约、定时任务预约开始/结束输入均补 `min="07:00"`、`max="22:15"` 与既有 5 分钟步长；手动输入越界会提示「预约时间须在 07:00–22:15 之间」并阻止提交。
- 定时任务 `runTime` 保持独立执行时刻，不套用开放时间；默认仍为 06:00。创建任务前新增 `beginTime/endTime` 完整校验，越界不会落库。

### 闭馆提示与持久化

- 新增共享纯函数 `isLibraryClosed()`：每天 **22:15（含）至次日 06:00（不含）**返回 true，覆盖 22:14、22:15、23:59、00:00、05:59、06:00 等边界。
- 主界面初始化后按需显示闭馆弹窗，文案固定为「当前时间图书馆系统已关闭，部分功能受到限制。」，按钮为「确认」；座位刷新与窗格/平面图切换不会重复触发。
- 未勾选时确认只关闭本次；勾选「永久关闭此提示」后，通过现有 `SettingService`/settings 表写入 `library_closed_notice_disabled=1`，刷新和重启均不再显示。设置读取失败不阻断主界面，保存失败会明确提示，不虚报永久设置成功。
- 新增 `web/views/closedNotice.ts`，并记录展示、跳过、永久关闭及读写失败日志；不影响其他业务 toast。

### 验证结果

- `pnpm -r typecheck`：shared、core、web、shell-electron 全部通过。
- core：**5 个测试文件、31 项测试通过**；新增开放时间上下界、无效日期、跨天等用例。
- shared：**3 个测试文件、17 项测试通过**；新增 8 项闭馆时段边界用例。
- Windows dev Electron 真机 UI：主界面结束默认 22:15，主界面/平面图/定时任务预约输入边界正确，定时执行时刻无 min/max；06:55–07:30 与 21:45–22:20 均被拦截，21:45–22:15 合法。
- 使用 `EASYLIBARY_DB` 指向独立测试库完成闭馆提示回归：普通确认后再次进入仍提示；永久关闭后设置为 `1`，刷新及重启 Electron 均不再提示。未创建真实预约或定时任务，未改写真实 seats.db。
- 真机只读接口返回 `code=300`（用户未登录），本轮功能与本地持久化验证不依赖登录；后续需要真实座位数据回归时再重新登录。

---

## v2.3 — 2026-11-28（包版本 2.3.0，M4 打包分发加固已完成）

### 品牌改造 + M4.1 打包链路 + M4.2 生产网络与出厂种子

v2.2 验收后进入 M4「打包分发加固」。先完成品牌改造，再打通桌面打包链路，并修复打包后渲染进程的网络通道、内置出厂种子库。包名 `@easylibary/*` 与目录名保持不变，仅用户可见显示名改为 **EasyLibrary**。

**品牌改造（用户可见层）**

- 应用/窗口/安装包显示名统一为 EasyLibrary；`index.html` 标题与主标题、主进程窗口 `title` 同步。
- 左上角品牌由蓝色「座」方块改为无水印 EL 书本图标 `<img class="logo">`，favicon 同步替换；生成六尺寸（16/32/48/64/128/256）无水印 `icon.ico`。
- 新增开屏 splash（白底、品牌图居中淡入），最短展示时长 `MIN_SPLASH_MS=3000`，主窗口 `show:false` 待 `ready-to-show` 且满 3 秒后再切换，经 CDP 实测约 2.97 秒。

**M4.1 打包链路（electron-builder）**

- 引入 electron-builder，独立 `electron-builder.yml`：appId `com.easylibrary.app`、productName EasyLibrary、`asar:true`、输出 `release/`，目标同时产出 **NSIS 安装版（可改安装目录、创建快捷方式）与 portable 免安装版**。
- 解决三个真实问题：①Vite `base` 改相对路径 `"./"`，保证 `file://` 加载时 `./assets`、`./logo.png` 可解析；②`npmRebuild:false` 直接用 better-sqlite3 的 N-API 预编译 `.node`，绕开本机无 Visual Studio 的 node-gyp 重编译，并用 `asarUnpack` 解包原生模块；③Electron/builder 二进制经 `ELECTRON_MIRROR`、`ELECTRON_BUILDER_BINARIES_MIRROR` 镜像下载，解决 GitHub 直连 ECONNRESET。
- 产物：`EasyLibrary Setup 2.2.0.exe`（约 130 MB，真机安装验证可行）、`EasyLibrary-portable-2.2.0.exe`（约 117 MB）、`win-unpacked/`；`.gitignore` 补充排除 `out/`、`release/`。

**M4.2 生产网络通道与出厂种子**

- 修复打包后登录「读取失败：网络请求失败: Failed to fetch」。根因：`web/src/main.ts` 写死 `apiBase:""`，dev 靠 Vite proxy 转发相对路径，打包后无 proxy 且页面是 `file://` origin，相对 fetch 必然失败；学校站点又无 CORS 头，不能直接绝对 URL。
- 方案（不关闭 webSecurity、不改 core 的 fetch）：主进程注册自定义协议 `el`（`registerSchemesAsPrivileged` 赋予 standard/secure/supportFetchAPI/corsEnabled），`protocol.handle` 把 `el://easylib/ic-web/...` 经 `net.fetch(new Request(target, request))` 完整透传 method/headers/body 转发到 `https://libzw.ustb.edu.cn`；渲染层桌面形态 `apiBase:"el://easylib"`，浏览器形态保持空串走 Vite proxy，dev/prod 行为一致。经 CDP 实测返回 HTTP 200 与真实业务 JSON、无 CORS 拦截。
- 出厂种子库 `resources/seed.db`：由当前库 checkpoint 后复制，清空 `fav_seats`、`scheduled_jobs` 与 `sqlite_sequence`，保留 `plug_tags` **1193 条（带电源 275）** 与默认 `settings`，去除 WAL 单文件交付。
- `electron-builder.yml` 加 `extraResources`（seed.db、splash.html、splash.png、logo.png）；主进程 `resourcePath()` prod 用 `process.resourcesPath`，首次启动若 userData 无 `seats.db` 则从种子复制（不覆盖已有数据）。`package.json` 加 `productName`，使 userData 落在 `%APPDATA%/EasyLibrary`。
- 实测：全新启动后 `%APPDATA%/EasyLibrary/seats.db` 正确生成，内容为 1193 标签、0 收藏/任务、1 设置，抽样设备数据真实；全 workspace 严格 `tsc --noEmit` 通过。旧 M3 空库测试残留目录已清理。

**M4.3 凭证 safeStorage 加密持久化**

- 此前 `ElectronAuthAdapter` 凭证仅驻内存，重启应用即丢失需重新登录。现接入 Electron `safeStorage`（Windows 走 DPAPI，与当前系统账户绑定），把整个 `Credential` 对象 `JSON.stringify` 后加密，落盘到 `userData/credential.enc`。
- 采用**异步 API**（`isAsyncEncryptionAvailable` / `encryptStringAsync` / `decryptStringAsync`）——同步版本在 Electron 45 已标记 `@deprecated` 即将移除；其中异步解密返回 `{ shouldReEncrypt, result }`，明文取 `result` 字段。
- 生命周期：登录成功后加密写入；启动时在窗口加载前 `await loadPersisted()` 解密恢复，渲染层经既有 `getCredential` 自动取回，AuthPort 接口与渲染层均无改动；登出时删除加密文件并清空内存。
- 优雅降级：加密后端不可用则仅保留内存态不阻断登录；换机/系统账户变更/文件损坏导致解密或解析失败时，捕获异常、清理残留并按未登录处理，不崩溃。
- 验证：独立 Electron 脚本实测加密后端可用、密文不含明文、加解密往返一致、损坏数据抛错可触发降级、删除成功；全 workspace 严格 `tsc` 通过、core 23 单测无回归；重新构建 NSIS 与 portable 两产物，启动稳定。完整「扫码登录→重启免登录」端到端待真机确认。

**M4.3 真机回归修复：el 协议 Cookie 注入**

- 真机登录后出现「登录态闪一下即退回未登录」。诊断确认根因：`Cookie` 属于 fetch forbidden header，渲染进程经 `el://` 发起请求时，手动设置的 Cookie 在到达主进程 `protocol.handle` 前就被 Chromium 静默剥离（主进程实测 `cookie=<none>`），`net.fetch` 不带 Cookie，服务端判未登录返回 `code:300`，`AppController.loadSeats` 据此 `setLoggedIn(false)`。
- 修复：不再依赖渲染进程透传 Cookie，改由主进程 `protocol.handle` 在转发前 `await auth.getCredential()` 取凭证，用 `headers.set("Cookie", ...)`、`headers.set("token", ...)` 主动注入（主进程 `net.fetch` 不受 forbidden-header 限制）；GET/HEAD 不挂 body，其余 method 透传流式 body。
- 验证：dev 下经可识别的测试凭证确认主进程实际注入 `Cookie` 头（`injectedCookie=TESTCOOKIE_MARKER=12345`），临时代码已全部移除；全 workspace `tsc` 通过，重新构建并打包 NSIS 与 portable 两产物。真实登录后的数据加载仍需真机最终确认。

**真机回归缺陷修复：已结束预约仍显示 + 平面图背景图不加载**

用户真机确认登录态可固化后，回归发现两个 UI 缺陷，均已定位并修复。

- 缺陷①「已手动结束的预约仍在『我的预约』显示」：经主进程解密真实 `resvInfo` 原始数据核对，发现手动提前结束的记录其 `endEarly` 字段**恒为 `false`**、`resvDelTime` 恒为 `null`，真正的结束标识是 `resvEndRealTime`（实际结束时间，未结束为 `null`）非空，以及系统权威状态码 `resvStatus` 的 bit7（`0x80`）置位。原逻辑仅判断 `endEarly`，导致已结束记录被时间分支误判为「使用中」。
- 修复（`core/remote/RemoteApiClient.ts`）：`normalizeReservation` 新增 `resvEndRealTime != null` 与 `resvStatus & 0x80` 双重结束判定，`endEarly`/`resvDelTime` 保留为兼容兜底；补充 `RawResvInfoRecord` 字段与 `RESV_STATUS_ENDED=0x80` 常量。新增 6 个针对性单测（手动结束、正常结束、bit7 兜底、取消、旧字段兼容、未开始），core 测试由 23 增至 **29 个全部通过**。
- 缺陷②「平面图所有房间提示『该房间无背景图』」：根因是 `planView.ts` 用绝对路径 `fetch("/mapbg/meta.json")`，生产 `file://` 下解析到文件系统根（如 `C:\mapbg\meta.json`）加载失败，元数据缓存为空。已改为相对路径 `fetch("./mapbg/meta.json")`，`meta.json` 内 `img` 本就是相对路径，相对文档目录正常解析。
- 验证：dev 与生产（`file://` + `el://`）两形态分别经 CDP 真机回归——「我的预约」仅剩 1 条进行中（手动结束的 09:00 记录已消失），平面图 10 个有座位数据的房间背景图全部加载（`naturalWidth≈1058`，无「无背景图」）。另核实「四楼北区(102057443)」座位接口返回空数组（学校端无数据），不渲染属正确行为，非缺陷。全 workspace `tsc` 通过，重新构建并打包 NSIS（130.28 MB）与 portable（117.13 MB）。

**M4.4 第一部分：electron-log 日志体系**

- 端口化：`shared/ports/LoggerPort.ts` 定义 `debug/info/warn/error` 四方法端口与 `createNullLogger()` 空实现，core 与壳层只依赖端口，不依赖 electron-log 本体，为 M5 Android 复用留出入口。
- 脱敏：`shared/utils/redact.ts` 按字段名关键字（token/cookie/password/passwd/secret/openid/jwt/credential/authorization/sessionid，小写包含匹配）递归替换为 `[REDACTED]`，`WeakSet` 防循环引用标记 `[Circular]`，`Error` 仅保留 `name/message`、`stack` 一律脱敏。
- 主进程：`electron-log 5.4.4`，`file.resolvePathFn` 指向 `userData/logs/main.log`、`maxSize=1048576`（超 1 MB 轮转为 `main.old.log`）、文件级别 `debug`、控制台级别打包后 `info` / dev `debug`，行格式含毫秒与 `[level]` 标签。
- 渲染层：新增 `web/adapters/logger.ts`，桌面形态 `IpcLogger` 经 `logger:log` IPC 交主进程统一落盘（落盘前主进程再脱敏兜底），浏览器形态 `ConsoleLogger` 直出 console；`AppContainer` 新增可选 `logger` 参数并以空实现兜底，向 `RemoteApiClient`、`SeatService`、`ScheduledService` 注入。
- 埋点覆盖：API 请求（method/url/是否带 body）、业务返回非 0（code/message）、网络异常、返回非 JSON、座位接口退避重试、一键选座各阶段（开始/校验失败/拉取失败/尝试下单/成功/顺延/全部失败）、定时任务创建/注册失败/取消/清空/结果回写、主进程应用启动退出、协议转发与转发失败、凭证恢复、单实例退出。日志中不输出 Cookie、token 原文。

**M4.4 第二部分：定时任务完整闭环**

- 原有缺陷：`onTrigger` 未注入定时器回调、重启后内存定时器丢失、到点后无执行与回写、过期 pending 悬挂。
- 触发链路：主进程 `MainProcessSchedulerAdapter` 注入回调，到点经 `mainWindow.webContents.send("scheduler:trigger", job)` 通知渲染层；preload/`ElectronBridge` 新增 `scheduler.onTrigger(cb)`（返回取消订阅函数）；渲染层 `main.ts` 订阅后调用 `AppController.runScheduledJob`。
- 执行与回写：`runScheduledJob` 按任务 `runDate`+`beginTime/endTime` 组装时段，复用 `SeatService.oneClickPick` 执行；结果经新增的 `ScheduledService.markResult` 回写 `status`（done/failed）、`seatName`、`message`；成功则刷新「我的预约」与座位，并经新增的 `AppFacade.notify` 发系统原生通知。
- 启动恢复：`index.ts` 新增 `restoreScheduledJobs`，窗口就绪后读取 pending——时间仍在未来则重新调度，已过期或时间非法则标 `failed` 并写明原因，避免悬挂任务。
- 长延时保护：Node `setTimeout` 超过 `2^31-1 ms`（约 24.8 天）会被截断成立即触发，适配器改为按最大步长分段挂载，每段落点重算剩余时间。

**M4.4 验证中新发现并修复的两个真实缺陷**

- ①定时任务时间解析失败：`runDate` 为 `YYYYMMDD` 紧凑格式，`new Date("20261128 12:22:00")` 解析为非法，导致任务根本无法注册（启动恢复日志报「时间格式非法」）。新增 `shared/utils/parseJobTime(runDate, runTime)` 先做格式校验再补分隔符，适配器、启动恢复、渲染层执行三处统一改用，并补 3 个单测。
- ②`el://` 协议转发 POST 失败：把 `request.body`（ReadableStream）直接塞进 `new Request`，undici 报 `RequestInit: duplex option is required when sending a body`，渲染层表现为 `Failed to fetch`，即所有下单/取消请求在桌面形态全部失败（GET 不受影响）。改为先 `await request.arrayBuffer()` 读出请求体再交给 `net.fetch`，彻底避开流式转发限制。
- 验证方式：用真实库的**副本**（`EASYLIBARY_DB` 指向临时文件，不动用户真实 `seats.db`）注入一条 3 分钟后执行的 pending 任务，启动完整 Electron 实例观测——启动日志「恢复定时任务：已重新调度」、到点打印「定时任务到点，通知渲染层执行」、渲染层执行并「回写定时任务执行结果 jobId=8」、数据库 `status=failed` 且 `message` 与执行结果一致；日志 `main.log` 正常落盘（约 54 KB），全文检索无 Cookie/token 原文。POST 修复经 CDP 在渲染进程内向只读端点发真实 POST 复核：请求体成功送达站点（服务端返回 405「Request method POST not supported」），不再 `Failed to fetch`。
- 测试与类型：全 workspace `tsc` 通过；core 29 个单测、shared 9 个单测（含 redact 6 个、parseJobTime 3 个）全部通过。

---

## v2.2 — 2026-11-27

### M3 Electron 薄壳：桌面窗口、SQLite 存储、原生通知、SSO 登录与主进程定时器

在 M2 浏览器形态之上新增 `packages/shell-electron`，用 Electron 做**桌面薄壳**：主进程负责窗口、系统存储、登录、通知与定时，渲染层完全复用 web 与 core，web 不反向依赖 shell-electron。经确认的三项选型：**better-sqlite3 本地存储、Electron 子窗口加载 SSO（不引入 Playwright/外部浏览器）、Electron 主进程定时器（跨平台，替代 Windows 计划任务）**。

**工程骨架（`packages/shell-electron`）**

- `electron-vite` 构建主进程/preload；主进程配置仅把原生模块 `better-sqlite3` 外部化，core/shared 以 TS 源码入口打包进产物；渲染层无独立构建，dev 加载 `http://localhost:5173`、prod 加载 web dist 的 `index.html`。
- 主进程 `index.ts`：创建 `BrowserWindow`（1280×860，`contextIsolation:true`、`nodeIntegration:false`、`sandbox:false`、注入 preload），单实例锁、标准生命周期、`setWindowOpenHandler` 把外部链接交系统浏览器；dev 开启远程调试端口 9222；`before-quit` 统一关闭数据库与调度器。
- 数据库路径解析 `resolveDbPath`：`EASYLIBARY_DB` 环境变量优先，dev 上溯到项目根 `seats.db`，prod 用 `app.getPath('userData')/seats.db`。

**四个主进程适配器（`src/main/adapters`）**

- `SqliteStorageAdapter`：better-sqlite3 映射四张表，`initSchema` 自动建表（含 `plug_tags` 索引）、WAL 模式，snake_case 落库 / camelCase 出参；upsert 用 prepared statement + 事务、`COALESCE` 保留旧名，收藏 `sort_no` 用 1-based，`updateScheduledJob` 动态构造 SET 子句；提供 `close()`。
- `ElectronAuthAdapter`：独立 partition `persist:easylibary-sso` 开 SSO 子窗口，轮询 `executeJavaScript` 读取 `sessionStorage.userInfo`，并从 `session.cookies` 过滤站点域拼出 Cookie 串，240 秒超时；凭证当前仅驻内存（加密持久化留 M4）。
- `ElectronNotificationAdapter`：Electron 原生 `Notification`，错误级映射 critical urgency，`isSupported` 兜底。
- `MainProcessSchedulerAdapter`：Node `setTimeout` 注册，可注入 `TriggerHandler`，校验触发时间晚于现在，`dispose` 清理。

**桥接与 IPC**

- `shared` 新增 `ElectronBridge` 类型（contextBridge 暴露形状：全异步方法 + `onCredentialChange` 订阅返回取消函数 + 全局 `Window.easylibary` 声明）。
- preload 经 `contextBridge` 实现完整 `ElectronBridge`（方法走 `ipcRenderer.invoke`，凭证变化用 `ipcRenderer.on` 订阅）。
- `registerIpc` 绑定 storage/auth/notification/scheduler 全部 `ipcMain.handle` 通道，对渲染入参做最小校验（对象/字符串/数组、id 必须为数字），凭证变化时向所有窗口 `webContents.send` 广播。
- web 新增 `createDesktopAdapters`：`IpcAuthAdapter` 登录/重载时把 Cookie 同步到 `document.cookie` 供 Vite proxy，`IpcNotificationAdapter` fire-and-forget，storage/scheduler 直接复用桥；`main.ts` 按 `window.easylibary` 是否存在选择桌面或浏览器端口。登录相关文案统一为「登录中/登录成功/已取消登录」。

**验证**

- 全 workspace（shared/core/web/shell-electron）严格 `tsc --noEmit` 通过；core **23 个用例全部通过**，无回归。
- 存储：真实库读取正确（标签 1193、收藏 5、scheduled job、settings 字段驼峰无误）；临时库写入冒烟全通过（upsert/收藏/reorder/remove/setSetting/createJob/updateJob/reset/clear），真实库未受影响。
- 原生通知（含 error 级）、调度器（schedule 后 exists=true、cancel 后 false）均实测通过。
- 桌面全量回归 **14 项通过**：初始渲染、SSO 登录、重载自动恢复登录态、统计、四态分布、插座标注往返、收藏、四个筛选、区域下拉与单房间、日期切换、平面图、三个弹窗、我的预约、退出登录（Cookie 同步清空）。
- 备份 `北科大图书馆选座_v2.2`：157 文件，已核对不含 auth.json、node_modules、dist、out 及 WAL 临时文件；五个包版本统一为 2.2.0。

---

## v2.1 — 2026-11-27

### M2 浏览器形态：Web 全量对接 core、IndexedDB 存储、与 Python 逻辑解耦

在 M1 平台无关 core 的基础上，把旧 `web/app.js`（1379 行单文件）的全部 UI 逻辑拆为类型化 TS 模块，对接 `AppFacade`，落地四个浏览器适配器，浏览器形态改用 **IndexedDB 持久化 + 凭证导入过渡方案**。旧 `server.py`、`web/` 仍保留作回退，但新界面已不再依赖任何 Python 进程。

**新增 / 改造（`packages/web`）**

- 工程骨架：`package.json`、`tsconfig.json`（严格）、`vite.config.ts`（dev 5173，`/ic-web` 代理到 `libzw.ustb.edu.cn`，`changeOrigin`）；`index.html` 迁入并改挂 `/src/main.ts`；`public/mapbg`、`public/plugmap`、`styles/style.css` 就位。
- 四个浏览器适配器：`IndexedDbStorageAdapter`（DB `easylibary` v1，stores：plug_tags/fav_seats/settings/scheduled_jobs）、`BrowserAuthAdapter`（凭证导入，localStorage 暂存）、`BrowserNotificationAdapter`、`BrowserSchedulerAdapter`。
- UI 模块化：`main.ts`（依赖注入+启动绑定）、`uiState.ts`、`context.ts`、`AppController.ts`（承载全部数据与操作）、`utils/dom.ts`，以及 `views/` 下网格、收藏、平面图、各弹窗、视图切换等模块；22 个旧 `api` 调用全部替换为 facade 方法，本地 analyze/freeSegments/validateWindow 统一从 core 引入。

**core 服务补齐**

- 新增 `SettingService`（get/set，委托 StoragePort）；`TagService` 增加 `bulkUpsert(tags, meta)` 返回 `BulkTagResult {written, count}`，保留 all/mark/reset；`AppContainer` 注册 settings、`AppFacade` 增加 `settings` 成员。

**回归中发现并修复的两个真实缺陷**

1. **浏览器 Cookie 禁止头导致 300**：实测服务端靠会话 Cookie 鉴权（只带 token 返回 300，只带 Cookie 成功），而浏览器把 `Cookie` 列为禁止脚本在 fetch 中设置的请求头，手动 Cookie 被静默丢弃。修复：`BrowserAuthAdapter` 登录时把凭证 Cookie 写入 `document.cookie`、退出时清除，让浏览器请求 `/ic-web` 自动携带、经 Vite proxy 转发。
2. **房间 DTO 字段映射缺失**：接口原始字段为 `roomName`/数字 `roomId`，领域模型为 `name`/string `roomId`，导致区域下拉选项显示 `undefined`。修复：`RemoteApiClient` 新增 `normalizeRoom`（对齐旧 `server.py normalize_room`，多路兜底），并补 2 个远程层回归测试。

**验证**

- `web`、`core` 严格 `tsc --noEmit` 通过；
- Vitest 由 21 增至 **23 个用例全部通过**（新增 `test/remote/RemoteApiClient.test.ts`）；
- 浏览器（1280 宽）全量回归 **14 项通过**：初始渲染、凭证导入、刷新自动登录、统计、房间/座位四态、插座标注、收藏、四个筛选、区域下拉与单房间、日期切换、平面图（铺图/菜单/悬停/偏好列表）、三个弹窗、我的预约、退出登录；
- 备份 `北科大图书馆选座_v2.1`：144 文件，已核对不含 auth.json、node_modules、dist，根版本 2.1.0。

---

## v2.0 — 2026-11-27

### M1 核心层抽取：TypeScript monorepo + 平台无关 core（内存/mock 适配器跑通）

在 M0 架构契约确认后，搭建 pnpm monorepo 骨架，把平台无关的业务规则与远程调用从 Python/JS 迁入纯 TypeScript 核心，用内存/mock 适配器与单测跑通。**本阶段不改动也不删除旧 `server.py`、`web/`（保留作对照回退），不涉及 Electron 与真实 SQLite。**

**新增结构**

- 根：`package.json`、`pnpm-workspace.yaml`、`tsconfig.base.json`（`strict` 一步开启）；`.gitignore` 补充 `node_modules/`、`dist/`。
- `packages/shared`：领域模型类型（Room/Seat/Reservation/Tag/Favorite/Setting/ScheduledJob）、五个端口接口（Storage/Auth/RemoteApi/Notification/Scheduler）、常量（站点、开放时间、规则、限流）、纯函数工具（时间解析/格式化、坐标解析）。
- `packages/core`：
  - `domain/`：`analyze`（座位状态判定）、`parseReservations`、`validateWindow`（解耦 UI toast，返回结构化原因）、`freeSegments`（开放区间参数化）；
  - `remote/`：`RemoteApiClient`（标准 fetch 重写，含鉴权头、`RateLimiter` 节流、2/4/8 秒退避重试、多区域低并发、下单 payload 与"我的预约"归一化）；
  - `services/`：Seat（含一键选座编排，成功即停、失败顺延）、Reservation、Tag、Favorite、Scheduled；
  - `AppContainer`：依赖注入组装，导出稳定 `AppFacade`。
- `packages/core/test`：内存/mock 适配器（InMemoryStorage、MockAuth/RemoteApi/Notification/Scheduler）。

**验证**

- `tsc --noEmit` 全 workspace 严格类型检查通过；
- Vitest 4 个测试文件、**21 个用例全部通过**（含一键选座成功、顺延、全不可约、空收藏、非法时段、下单失败等编排场景）；
- 备份 `北科大图书馆选座_v2.0`：92 文件、18 目录，已核对不含 auth.json、node_modules、dist。

---

## v1.14 — 2026-11-27

### 定时选座：执行日期入口默认提前两天（v2.0 前小版本）

在定时选座弹窗把计划任务的执行日期做成明确可选入口，默认值由原来的「提前一天（明天）」改为「**提前两天**」，用户仍可自行选择其他日期。

**改动（仅 app.js；server.py、index.html、style.css 未改动）**

1. 原 `tomorrowISO()` 重构为通用的 `futureDateISO(days)`（返回今天起第 N 天的 `YYYY-MM-DD`）；
2. 执行日期输入框 `#jobRunDate`：默认值改为 `futureDateISO(2)`（提前两天），新增 `min=futureDateISO(0)`（禁止选过去日期），说明文字改为「默认提前两天，可自选其他日期」；
3. `submitJobCreate` 新增前端兜底：由执行日期+时间构造 trigger，若无效或不晚于当前时间则拦截提示（后端 `create_scheduled_job` 原有「必须晚于当前」校验保留，双重保险）。

**验证**

- node --check 通过；真机（1280×900）打开定时选座：默认日期为当天 +2（实测 2026-11-27 → 2026-11-29）、min 为当天、说明文字正确；
- 完整链路：创建后任务 pending、runDate/runTime 与预约时段正确，系统计划任务注册；随后取消，确认无残留任务、无 EasyLibary_SeatPick 系统计划；
- 另完成「登录态固化可行性」调研（仅分析、未改动登录逻辑），结论见同目录《登录态固化可行性分析.md》。

---

## v1.13 — 2026-11-26

### 第二种视图模式：平面图视图（v2.0 前临时插入的小版本）

主界面新增「窗格视图 / 平面图视图」分段切换，原视图正式命名为**窗格视图**；平面图视图复刻官网原生平面图实现，并把官网仅显示座位名的悬停增强为信息预览窗格，点击座位弹出操作菜单。选择写入 localStorage，刷新与重启后保持。

**A. 官网实现调研（真机登录、只读）**

1. 系统为 Vue SPA（hash 路由），首页区域卡片点击经编程式路由跳到 `#/ic/seatPredetermine/<roomId>`；
2. 官网座位元素是 `div.draggable`，样式为 `left/top` 百分比 + 16×16 像素，原生 `title` 仅给「座位名 + 空闲时间」；
3. 网络接口排查：`seatMenu`/`roomMenu` 只返回楼层树与空间类型、`openScope` 只返回开放时段，**均不含坐标**；座位实时数据 `/ic-web/reserve` 中**每个座位对象自带 `coordinate` 字段（百分比字符串 "left,top"）**，这就是定位数据源，本地 `/api/seats` 完整透传、134 座 0 缺失；
4. 状态 class 实测：green（空闲）、yellow（已签到使用）、gray（不可选）、yellowGreen（左绿右黄渐变）。

**B. 悬停数据复用结论（回答核心问题）**

悬停所需全部信息——状态（analyze 用已抓数据）、带电（state.tags）、可用时间段（从已抓 resvInfo 计算）、坐标（coordinate）——都在现有 `state.seats + state.tags` 中，**可 100% 复用、无需重新请求，因此鼠标移上去立即显示，不等 1 秒**。

**C. 前端实现（index.html / app.js / style.css；server.py 未改动）**

1. 顶部新增视图分段切换 `#viewSeg` 与 `#planView` 容器（与 `main#rooms` 并列、默认隐藏）；新增悬停浮层 `#seatPreview`、点击菜单 `#seatMenu`、预约弹窗 `#planReserveMask`（含开始/结束时间输入，step=300）；
2. 核心函数：`switchView`（切容器、写 localStorage、同步按钮）、`parseCoordinate`（解析 coordinate）、`positionFloat`（浮层跟随鼠标并防超出视口）、`freeSegments`（开放区间 07:00–22:15 减去 parseResv 占用、合并重叠后求全部空闲段）、`renderPlanView`（按 roomId 分组、mapbg 背景、每座绝对定位点、绑定 mouseenter/mouseleave/click）；
3. 悬停预览窗格：座位名 + 区域、所选时段状态、此刻状态、电源（有无插座）、今日全部空闲时间段；
4. 点击菜单三选项：预约（选择时段）、收藏/取消收藏、标记有插座/取消插座标记，文字随当前状态变化；点击时同时隐藏悬停预览；
5. 平面图预约：弹窗内单独选择时段，临时改 `state.begin/end` 走 `validateTimeWindow` + `reserveSeat`，成功后重渲染并恢复原窗口；点外部或滚动/缩放自动关闭浮层。

**D. 重叠问题与解决**

- 真机验证发现：座位点最初用固定像素（min-width 19px），窄窗下点不随容器缩放，而相邻座位最小中心间距仅约 1.88%（实测 10 房间 1.88%–3.89%），导致相邻点互相覆盖、真实点击命中错误元素（JS .click() 正常，证明逻辑无误）；
- 解决：① 画布设最小渲染宽度 880px（此时 1.88%≈16.5px），窄屏容器内横向滚动而非压缩；② 座位点缩小为 14×11px，默认只显示状态色块、不显示文字（避免文字竖排拥挤），悬停时放大 1.6 倍并显示横排座位名；改后 `elementFromPoint` 命中正确座位。

**E. 验证与数据**

- node --check（app.js）、py_compile（server.py）通过；
- 真机（1280×900）实测：视图双向切换与持久化、10 房间 1193 座位全部准确铺图、状态色块清晰不重叠、悬停预览信息完整、真实点击菜单弹出三选项、预约弹窗与时段选择正常；
- 时段校验：太短（<30 分）、太长（>930 分）、开始不早于结束、非 5 分钟倍数均被拦截，合法窗口放行；
- 收藏与插座标记完整往返（add→remove）后数据恢复原状，未污染；窗格视图全部原有功能（统计、筛选、收藏、标记、我的预约）回归正常；
- 收尾：计划任务为 null、无残留系统任务、收藏 0 条、标记库为历史数据；v1.13 备份 41 文件、排除 auth.json/__pycache__/logs。
- 两个默认设计（全部区域纵向平铺、悬停列出今天全部空闲段）若需调整可改 `renderPlanView` 与 `showSeatPreview`；固有限制沿用：登录态过期无法自动重新扫码。

---

## v1.12 — 2026-11-26

### 定时选座计划任务（v2.0 前临时插入的小版本）

在用户选定的时间（默认 06:00）自动执行一键选座。关闭主程序后任务仍在、到点仍执行；电脑关机/未登录则不执行且重启后不补跑；重启应用后仍可在入口查看与关闭；执行结束无论程序是否开启都通知用户。全程 logging。

**A. 后端：数据表 + 计划任务管理（server.py）**

1. 新增常量 `SCHED_TASK_NAME="EasyLibary_SeatPick"`、`SCHED_RUN_FILE`、`NOTIFY_PS_FILE`，并自动定位同目录无窗口解释器 `pythonw.exe`（`_find_pythonw`）；
2. `init_db` 新增 `scheduled_jobs` 表：task_name UNIQUE、run_date/run_time、begin_time/end_time、status（pending/success/failed/cancelled/expired）、seat_name、message、notified、created_at/updated_at；
3. 计划任务管理（均经完整路径 `C:\Windows\System32\schtasks.exe` 调用，subprocess 以 GBK 解码）：
   - `schtasks_create`：`/Create /SC ONCE /RL LIMITED /IT /F`，一次性、仅交互式登录运行（免密码；关机/未登录不触发、不补跑），动作为 `pythonw.exe scheduled_run.py`（绝对路径）；
   - `schtasks_exists/schtasks_delete`（删除幂等）；
   - `reconcile_jobs`：启动时若 pending 任务触发时间已过，认定为关机/未登录错过，标记 `expired` 并删除系统任务；
   - `create_scheduled_job`（校验时间晚于当前、时段格式，先清理旧 pending 再注册）、`cancel_scheduled_job/clear_scheduled_job/mark_job_read/mark_job_result`；
4. 后端独立选座能力（不依赖前端页面）：
   - `_parse_seat_dt` 兼容毫秒/秒时间戳与字符串；`seat_window_free` 复刻前端 `analyze` 的 free 条件（openState≠0、devProp&2、onlyView 检查、resvInfo 区间重叠判定 `sb<end 且 se>begin`）；
   - `reserve_backend` 与 `/api/reserve` 同一 payload 口径；`backend_one_click_pick` 按收藏 `sort_no` 顺序找窗口可约座位、下单、失败顺延，返回 (status, seat_name, message)；
5. 路由：新增 `GET /api/scheduled-job` 与 `POST /api/scheduled-job`（create/cancel/clear/read 分支）。

**B. 独立执行与通知（scheduled_run.py / notify.ps1）**

- `scheduled_run.py`：由计划任务以 pythonw 无窗口启动（先把脚本目录加入 sys.path 再 import server）。流程：setup_logging → 读 pending（无则清理退出）→ `backend_one_click_pick` → `mark_job_result` → `schtasks_delete` → 发送通知；未预期异常用 `log.exception` 兜底；
- `notify.ps1`：经 PowerShell 5.1 用 WinRT `ToastNotificationManager` 构造原生 Toast（代码全英文、中文走参数，避免编码问题），实测返回 TOAST_OK；
- 双保险：原生 toast 负责程序未开启时的系统级通知，程序内 `loadJob` 在重启后检测未读历史并弹 toast + 标记已读。

**C. 前端：定时选座弹窗（index.html / app.js / style.css）**

- 控制栏新增「定时选座」按钮与弹窗：有 pending 时显示执行日期/时间/预约时段与「取消任务」；无任务时显示表单（执行日期、执行时间默认 06:00、预约开始默认 07:00、结束默认 22:15）与「创建」；有历史时显示结果卡片与「清除」；
- 时段在弹窗内单独配置（不沿用页面当前时段）；`init` 末尾独立 `loadJob(true)`，不依赖登录态，重启后仍能读出任务与结果。

**D. 验证与数据**

- py_compile（server.py、scheduled_run.py）、node --check（app.js）全部通过；
- 真机创建次日 06:00 任务：`schtasks /Query` 确认 Status=Ready、Next Run 正确、Run As 当前用户、One Time Only、Interactive only、Task To Run 路径正确；取消后系统任务删除、库标记 cancelled；
- 过期逻辑：脚本验证触发时间已过的 pending 被 reconcile 标记 expired PASS；
- 判定一致性：用前端导出的同一份座位快照（1193 座、前端 frontFree=401）交后端 `seat_window_free` 判定得 backFree=401，完全一致（两次独立拉取出现的 396/401 差异仅为数据时间点不同，非逻辑差异）；
- 编排：monkeypatch `backend_one_click_pick`（不真实下单）跑通 `scheduled_run.main`，确认结果回写 success、系统任务删除、通知被调用；原生 toast 实测 TOAST_OK；
- 收尾：scheduled_jobs 恢复 0 行、无残留 EasyLibary_SeatPick 系统任务、PRAGMA integrity_check=ok；临时测试脚本与快照已清理；v1.12 备份排除 auth.json、__pycache__、logs。
- 固有限制：若 06:00 时 auth.json 登录态过期，无法自动重新扫码（需人工微信），此时返回 failed 并通知「登录态缺失或已过期」。

---

## v1.11 — 2026-11-26

### 收藏座位偏好排序 + 一键选座（开发计划功能 3）+ 修复已标注插座统计

功能与收藏界面深度融合，用户直接在收藏栏维护偏好顺序并一键选座。

**A. 后端：偏好排序（server.py）**

1. `favs_all` 返回字段补充 `sortNo`（SELECT 增加 sort_no）；
2. 新增 `fav_reorder(ordered_ids)`：按传入 devId 顺序重写 `sort_no`（enumerate 从 1 开始连续编号），非数组参数直接拒绝；
3. 路由：POST `/api/favs` 新增 `action=reorder` 分支（body 含 `order` 列表），与 add/remove 并列。

**B. 前端：收藏栏排序 + 一键选座（index.html / app.js / style.css）**

1. 收藏栏标题改为「★ 喜爱座位（偏好列表）」，头部右侧新增蓝色「一键选座」按钮，并加一行操作说明；
2. 每个收藏方格左上角显示金色偏好序号（1..N），悬停右下角出现 ▲▼ 上移/下移按钮，点击交换相邻项并调 `reorder` 同步 sort_no（首尾自动禁用）；
3. 把实际下单逻辑抽成可复用的 `reserveSeat(seat)`（返回 boolean），时间校验抽成 `validateTimeWindow()`；`submitReserve` 改为复用这两个函数，行为不变；
4. 新增 `oneClickPick()`：先做时间规则校验（30–930 分钟、5 分钟粒度、开始早于结束），`await loadSeats()` 刷新最新数据，再按 `state.favs` 顺序找第一个 `analyze(seat).state==='free'` 的座位调 `reserveSeat`，成功即停（幂等防重复），下单失败/被抢则 continue 顺延，遍历完给出 toast；用 `oneClickBusy` 标志防重复点击。

**C. Bug 修复：已标注插座数与座位总数相等（1193）**

- 根因：`renderRooms` 用 `Object.keys(state.tags).length` 统计，等于全部在库记录数（含 plug=0），而非有插座数。
- 修复：改为 `Object.values(state.tags).filter(v => v === 1).length`，只统计有插座座位。真实数据下由 1193 修正为 **275**。

**D. 数据与验证**

- 开发中发现当前 seats.db 曾回退到出厂 map/310 状态，已重新调用 import-sheet 恢复 datasheet 权威数据：1193 条全 sheet、带电源 275、0 无效编号；
- 验证：py_compile、node --check 通过；后端 reorder 接口（add→逆序重排→非法参数拦截→清理）PASS；CDP 真机确认 statTagged=275、收藏序号与一键选座按钮/说明正常渲染；干跑验证一键选座正确跳过 busy 座位、选中偏好顺序中第一个 free 座位（F1A006），reorder 后结果一致；测试用临时收藏已全部清理，fav_seats 恢复 0 条；PRAGMA integrity_check=ok；v1.11 备份排除 auth.json、__pycache__、logs。

---

## v1.10 — 2026-11-26

### 插座数据治理（开发计划功能 4）+ 修复已结束预约仍显示

**A. 插座数据治理（4 个子项）**

- 后端（server.py）：
  1. 新增 `settings` 表（键值对）与 `get_setting/get_settings/set_setting`，新增设置项 `map_extract_enabled`，默认 `"0"`（关）；
  2. 新增 `parse_datasheet/import_datasheet`：解析 datasheet（按 F1A…F4C 前缀 + 三位编号），经 `dev_name` 映射到数字 dev_id，权威重写全部座位的 plug，来源标记为 `sheet`；
  3. 新增 `tag_set_one`：单条手动标记有/无插座，来源标记为 `user`；抽出 `_import_plugmap_rows` 复用平面图读取；
  4. 新增 `reset_plugs_to_default`：用 web/plugmap 出厂数据整体重置（source=map）；
  5. 改造 `init_db`：建 settings 表、补默认设置；空库时仅当 `map_extract_enabled=1` 才自动导入，默认关则跳过；
  6. 路由：新增 GET/POST `/api/settings`、POST `/api/plugs/reset`、POST `/api/plugs/import-sheet`；扩展 POST `/api/tags` 支持单条标记（body 含 devId+plug）。
- 前端（index.html/app.js/style.css）：
  1. 座位卡新增「标记有插座 / ⚡ 取消标记」按钮，独立点击不触发预约，写库后即时刷新；
  2. 顶部新增「插座设置」按钮与设置弹窗：一个自动提取开关（checkbox）+ 一个「恢复默认」按钮（带确认）；
  3. 配套新增 `.plug-edit`、`.set-list/.set-row` 样式。

**B. Bug 修复：已手动结束的预约仍显示在“我的预约”**

- 根因：`get_my_reservations` 只识别 `resvDelTime`（取消）与时间区间，未识别“手动提前结束”。原始数据中该记录 `endEarly=True`（在用记录为 False），故在时段内被误判为 using。
- 修复：状态判定加入 `endEarly`，顺序为 取消 > 手动结束(ended) > 未开始 > 使用中 > 已结束；前端本就只显示 pending/using，故 ended 不再出现。实测 F3B075 正确变为 ended、F2B002 保持 using。

**C. 数据与验证**

- 初次集成：datasheet 273 个编号中 F1B127、F1B128、F1B131、F1B132、F1B135 这 5 个在系统中不存在（F1B 实际仅到 F1B124），已识别并跳过，当时带电源 268。
- **F1B 数据修正（同日）**：用户确认 F1B 标注有误并更新 datasheet，F1B 段重写为 34 个真实编号（预检查 0 无效）。重新导入后最终结果：1193 条全部 source=sheet，**带电源 275**（F1B 实际有效由 27 修正为 34，净增 7）；设置仍为默认关。
- 验证：py_compile、node --check 通过；单条标记往返与非法 plug/不存在座位拦截、设置开关切换、恢复默认（→310/map）、重新集成（→275/sheet）全部端到端通过；PRAGMA integrity_check=ok；日志中 captcha 等敏感值均为 `***`，无真实泄露；v1.10 备份已同步最新 datasheet 与 seats.db（排除 auth.json、__pycache__、logs）。

---

## v1.9 — 2026-11-25

### 新增 Logging 日志体系（开发计划功能 2）

- 目标：用标准库 `logging` 替代散落的 print，建立可观测性，为后续复杂功能与桌面端重构排错打底。**业务与网络逻辑零改动。**
- 改动（server.py）：
  1. 新增 `setup_logging()`：控制台 + 文件双输出；文件用 `RotatingFileHandler` 轮转（单文件 2MB、保留 5 份、UTF-8 编码），日志写入 `logs/seat.log`；
  2. 分级：文件固定记录 DEBUG，控制台默认 INFO；可用环境变量 `SEAT_LOG_LEVEL`（DEBUG/INFO/WARNING/ERROR）调整控制台级别；
  3. 新增 `redact_sensitive()`：递归把 token、cookie、captcha、password、openid 等敏感字段替换为 `***`，请求体仅在 DEBUG 记录且经脱敏；
  4. 替换全部 print，并在关键路径埋点：服务启动、init_db 初始化、外部 API 请求/响应/HTTP 与网络异常、限流退避重试、扫码登录状态、预约/取消、静态 HTTP 访问；
  5. 新增 `logs/` 目录并写入 .gitignore（`logs/`、`*.log`），备份时一并排除；重复初始化不叠加 handler。
- 验证：
  1. `py_compile` 通过；后台启动冒烟，端口 8765 正常监听，/api/now、/api/status、/api/tags、/api/favs 均正常，标注数据 1193 条（来源全 map）保持不变；
  2. 脱敏函数单元测试全部通过（含嵌套/列表），轮转与级别配置正确（文件 DEBUG/控制台 INFO、2MB×5），重复初始化 handler 数量保持 2；
  3. 全量检索日志目录，token/cookie/secret/uuid/password/captcha/open_id 等敏感词 0 命中；控制台中文无乱码；
  4. stop.ps1 对新版服务仍可正常停止、端口释放、退出码 0。
- 备注：夜间学校选座系统已关闭，本轮未对校外接口发起请求，相关请求级日志待白天实际使用时自然产生；按迭代规则先补了 v1.8 备份，再完成 v1.9 备份（均排除 auth.json、__pycache__、logs）。

---

## v1.8 — 2026-11-25

### 系统排查无样式根因 + 新增安全退出程序

- 问题：重启电脑、运行启动.bat、尝试全部历史版本后页面仍为纯 HTML 默认样式。经客观证据排除 MIME 类型、代理、文件损坏、服务停止、浏览器策略/DLL 注入、Service Worker 等方向。
- 根因方向：本机唯一活跃第三方安全软件为卡巴斯基，其「卡巴斯基保护」扩展（webRequest/declarativeNetRequest，document_start 注入 content_blocker、css_anti_banner）在完整加载时拦截/干扰本地子资源；对照实验中该扩展未加载的所有环境均正常。排查中该扩展被禁用并清理，页面恢复正常。
- 新增安全退出程序：stop.ps1 + 停止.bat（纯 ASCII）。按端口定位并校验命令行含 server.py，先优雅退出再强制终止，确认端口释放；数据库短连接自动提交，终止不损坏数据（integrity_check=ok、1193 条不变）；重复运行幂等。初版 stop.ps1 因 UTF-8 无 BOM 含中文，被 PowerShell 5.1 按 GBK 误读导致解析错误，已改为纯英文 ASCII 修复，并在 PS 5.1 下端到端验证通过。
- 验证：headless 与真实配置对照页面样式完整、登录态正常；停止脚本实测端口释放、进程清零。

---

## v1.7 — 2026-11-25

### 功能增量：SQLite 数据库 + 插座数据入库 + 喜爱座位收藏 + 区域折叠 + 插座数据弹窗

集成同级「功能增量包」的新功能与界面设计。**只新增功能，网络与请求逻辑（限流、重试、SSL、启动时序、api() 封装）完全沿用，未做任何改动。**

- 新增功能：
  1. SQLite 数据库（seats.db）：新增 plug_tags、fav_seats 两张表；启动时自动建库，plug_tags 为空时自动遍历 web/plugmap 导入识别数据，跳过下划线开头文件；
  2. 插座数据入库：识别结果（带电源/普通）持久化到数据库，替代旧的 localStorage 标注；首次加载时把旧版本机标注（ustb-seat-plugs）一次性迁移入库后清除；新增「只看有插座」筛选；
  3. 喜爱座位收藏：座位卡右下角收藏星（☆/★），顶部「★ 喜爱座位」区按实时状态（空闲/在用/预约/不可选）上色，绿色方格可直进预约，× 可取消，收藏持久化到数据库；
  4. 区域折叠：单个区域点标题栏折叠/展开，工具栏「收起全部/展开全部」，折叠状态持久化，刷新后保持；
  5. 插座数据弹窗：按区域名（而非 roomId）匹配平面图与识别点，渲染区域平面图、带电源/普通座位分布，可一键写入数据库（UPSERT 幂等）。
- 后端（server.py）：新增 db_conn、init_db、tags_all、tags_upsert、favs_all、fav_add、fav_remove 等数据库函数；新增 GET/POST /api/tags、GET/POST /api/favs 路由；main() 在启动 HTTP 服务前调用 init_db()。
- 前端（web/app.js、index.html、style.css）：state 增加 tags/favs，新增标签加载、收藏、折叠、地图弹窗全套函数与样式；角标改为仅展示；启动链先加载标签、登录后加载收藏再加载座位。
- 调试中发现并修复的两个缺陷：
  1. 折叠 key 类型不匹配：toggleFold 传入的 roomId 是数字，而恢复折叠时用 String(key) 匹配，Set 中数字与字符串不相等，导致单个折叠刷新后丢失——改为在 toggleFold 开头统一 String(key)；
  2. 收藏方格刷新后卡在「数据加载中」：loadFavs 在 loadSeats 之前执行，初次渲染时座位数据未就绪，而 loadSeats 完成后未重新渲染收藏区——在 loadSeats 渲染后补一次 renderFavs()。
- 逐一验证结果：
  1. 冷启动自动建库并导入 1193 条标注（带电源 310、普通 883），与各区域电源位合计完全吻合；
  2. 「只看有插座」筛选只显示带电源座位；旧标注迁移入库后 localStorage 清除（已用测试数据验证并清理）；
  3. 收藏/取消、收藏方格实时状态上色、刷新持久化均正常；
  4. 单区域折叠、收起/展开全部、刷新保持均正常；
  5. 10 个有座区域全部能按区域名正确匹配平面图与识别点，2 个 0 座位区域无识别数据符合预期；重复写入总数不变，幂等性通过；
  6. node --check、py_compile 全部通过，页面最终统计：已标注插座 1193、座位总数 1193。

---

## v1.6 — 2026-11-25

### 修复：登录态过期导致的无限转圈 + favicon 404

- 根因：
  1. 登录态失效后取不到区域列表，loadSeats 与 loadRooms 之间无终止递归，页面永远“加载中”；
  2. 后端把所有子区域的未登录错误包装成 -1，前端无法识别登录过期；
  3. 浏览器自动请求 favicon.ico，持续产生 404 日志。
- 改动：
  1. web/app.js：loadSeats 补拉区域后若仍为空，显示友好提示并停止，不再递归；新增全局错误捕获，未来任何异常直接显示在页面上；
  2. server.py：fetch_seats_multi 在所有子区域均为未登录时透传 code 300；/favicon.ico 返回 204；
- 验证：
  1. 硬刷新后页面完整显示，顶部正确显示“未登录”，座位区显示友好提示而非无限转圈；
  2. 多区域 /api/seats 与 /api/my 均返回 code=300；
  3. /favicon.ico 返回 HTTP 204；
  4. app.js node --check 通过。

---

## v1.5 — 2026-11-25

### 修复问题 5：启动后页面空白/一直转圈

- 根因：旧启动脚本先开浏览器后启服务，首个请求连接被拒绝；前端初始化链无错误兜底，一次失败即整页空白；浏览器可能缓存旧脚本。
- 改动：
  1. 启动.bat 重写：端口占用检测、独立窗口启动服务、等待端口就绪（最多 30 秒）再开浏览器、重复启动不重复建实例，纯英文避免编码问题；
  2. web/app.js：api() 对 GET 网络错误自动重试 3 次（间隔递增），POST 不重试；全部失败返回友好错误；init 启动链加 try/catch；
  3. server.py：静态资源加 Cache-Control: no-cache 响应头。
- 验证：
  1. 冷启动 bat 退出码 0，浏览器完整渲染 1193 个座位；
  2. 重复启动服务 PID 不变、仅一个 python 进程；
  3. api 重试 4 个场景全部通过；
  4. 响应头确认静态 no-cache、接口 no-store。

---

## v1.4 — 2026-11-25

### 修复问题 4：auth.json 凭证防泄露

- 现象：auth.json 保存真实 token、cookie、学号、姓名，若项目纳入版本管理存在泄露风险。
- 改动：新增 .gitignore，忽略 auth.json、__pycache__/、*.pyc、*.pyo、Thumbs.db、.DS_Store；README 安全提示继续保留。
- 验证：当前机器未安装 git 命令，按 gitignore 语义完成 8 个路径的匹配验证——auth.json（含任意层级）与缓存文件命中忽略，server.py、app.js、index.html、README.md 等程序文件均不命中，全部通过。
- 至此，待修复问题清单 4 项全部处理完毕。

---

## v1.3 — 2026-11-25

### 修复问题 3：关闭了 SSL 证书校验（安全规范）

- 现象：旧版 ssl_ctx 显式设置 check_hostname=False、verify_mode=CERT_NONE，所有请求不校验服务器证书，存在中间人攻击隐患。
- 改动（server.py）：删除上述两行，仅保留 ssl.create_default_context()，恢复系统默认的主机名检查与证书链校验。
- 验证：
  1. /api/rooms 正常返回 12 个区域；
  2. /api/my 正常返回；
  3. 全区域 /api/seats 返回 1193 个座位、0 错误；
  4. 浏览器页面加载正常，无证书验证错误。

---

## v1.2 — 2026-11-25

### 修复问题 2：区域列表 totalNum / idleNum 显示为 0

- 现象：当前生效的 /room/getAll 不返回 totalNum、idleNum，归一化后这两个字段为 0，区域下拉看不到座位数与空闲数。
- 选型：不采用后端补拉（会额外产生 12 个请求、加剧限流），改为前端回填，零额外网络请求。
- 改动：
  1. web/app.js：renderRooms 统计每个区域时，把真实座位数与此刻空闲数回填到 state.rooms 对应对象；
  2. 新增 refreshRoomSelect()，在渲染完成后刷新区域下拉，有数据的区域显示「空闲 x/共 y」，0 座位区域只显示名称，并保留当前选中项；
  3. server.py：normalize_room 增加注释，说明这两个字段在 getAll 下取不到、以前端回填为准。
- 验证：10 个有座位区域全部正确显示「空闲 x/共 y」，各区域座位数之和 1193，与页面统计一致；2 个 0 座位区域只显示名称。

---

## v1.1 — 2026-11-25

### 修复问题 1：全区域并发拉取触发限流，导致区域丢失（主要缺陷）

- 现象：旧版 `fetch_seats_multi` 以 6 并发请求 /reserve，学校接口返回「请求频繁,请稍后重试」，12 个区域仅成功 3 个、只拿到 284 个座位。
- 改动（server.py）：
  1. 并发数由 6 降为 2（新增常量 `SEAT_MAX_WORKERS`）；
  2. 新增全局节流（`_seat_rate_lock` + `SEAT_REQUEST_GAP=0.6`），相邻真实请求间隔不小于 0.6 秒；
  3. 新增 `_is_retryable_error` / `_throttled_reserve` / `fetch_one_seat_room`，对限流消息和网络错误（code=-1）按 2/4/8 秒指数退避重试，最多 3 次；未登录（code=300）等业务错误不重试。
- 验证：
  1. 重试逻辑 5 个模拟场景全部通过；
  2. 真机连续 3 轮全区域拉取，每轮 12 区域全成功、1193 个座位、0 错误，单轮约 7.4 秒；
  3. 浏览器「全部区域」实测座位总数 1193，多区域渲染正常。

---

## v1.0 — 初始版本

- Python 标准库本地服务（server.py）+ 原生 Web 前端（web/）。
- 功能：微信扫码登录、区域与座位实时拉取、四态判定（空闲/正在使用/已被预约/不可选）、一键预约、取消预约、插座本地标注与筛选。
- 2026-11-25 完成全量代码审查与真机实测，确认整体可行并整理出待修复问题清单（见「待修复问题.md」）。
