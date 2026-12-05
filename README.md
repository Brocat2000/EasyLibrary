# EasyLibrary

北京科技大学图书馆选座桌面工具。查询空座、按平面图挑座、收藏常用座位、标注插座、一键预约和定时选座，全部在本机完成。

> 个人学习项目，与学校及图书馆无官方关联。座位与预约数据来自学校图书馆座位系统，接口若调整可能失效。

## 项目初衷

EasyLibrary 由 Brocat2000 与伙伴共同开发，希望让选座更方便，把时间留给更有意义的事。

## 使用约定

- **访问频率**：当前版本及以后由 Brocat2000 维护的所有版本，对图书馆系统的访问频率与正常人类访问频率一致，不会给图书馆系统造成额外负担。
- **禁止抢座脚本**：为保证资源平等，任何人不得以本项目源码为基础制作任何自动化抢座、占座脚本。学校凭证隔日过期，本身也不支持此类操作；违者后果自行承担。
- **定时选座的边界**：本项目提供的定时选座是用户设定时间后执行的一次预约，不做高频轮询，也不批量占座。

## 功能

- **座位查询**：日期、时段、区域筛选，显示空闲、正在使用、已预约、不可选四态。
- **两种视图**：窗格视图按房间列座位卡；平面图视图在图书馆平面图上叠加座位点位，点位与桌位对齐。
- **时间规则**：统一 07:00–22:15 可预约，最短 30 分钟；22:15–次日 06:00 显示闭馆提示，可永久关闭。
- **插座标注**：手动标记座位是否带插座，楼层条显示“其中 X 个带插座”，仅当 X>0 时高亮。
- **收藏与一键选座**：收藏常用座位并按偏好排序，一键选择可用座位。
- **定时选座**：指定执行日期、时刻和预约时段，到点自动执行；应用重启后自动恢复任务。
- **登录态固化**：凭证经 Electron `safeStorage` 加密后保存在本机，重启免重复扫码。
- **软件信息页**：软件信息、使用指南、Android版、隐私与数据、开源许可、更新日志六个标签，文案支持本机覆盖。
- **自动更新**：安装版通过 GitHub Releases 检查、下载并安装新版本；免安装版提示手动下载。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 桌面壳 | Electron 45 + electron-vite 6 |
| 前端 | TypeScript 7 + Vite 8（原生 DOM，无框架） |
| 本地存储 | better-sqlite3（WAL） |
| 日志 | electron-log（文件 + 控制台，敏感字段脱敏） |
| 打包与更新 | electron-builder 26 + electron-updater 6 |
| 测试 | Vitest |
| 包管理 | pnpm workspaces |

## 目录结构

```
北科大图书馆选座/
├─ packages/
│  ├─ shared/          模型、端口契约、常量与纯工具
│  ├─ core/            平台无关领域、远程接口与服务层
│  ├─ web/             渲染层（浏览器形态与桌面壳共用）
│  └─ shell-electron/  Electron 主进程、preload、桌面适配器与打包配置
├─ .github/workflows/  tag 触发的构建与 Release 发布
├─ server.py           v1 Python 回退实现（见 README-v1-legacy.md）
├─ web/                v1 静态页面，仅作回退保留
├─ 开发计划.md          路线图、里程碑与评分
├─ M5需求与验收计划.md   当前阶段需求与验收口径
└─ updates.md          逐版本更新与验证记录
```

## 开发

环境要求：Node.js ≥ 20、pnpm、Windows（打包目标为 Windows x64）。

```powershell
pnpm install

# 浏览器形态，访问 http://localhost:5173
pnpm --filter @easylibary/web dev

# 桌面形态（开发态加载 5173，登录走 Electron SSO 子窗口）
pnpm --filter @easylibary/shell-electron dev

# 类型检查与全部测试
pnpm -r typecheck
pnpm -r test
```

当前测试规模：shared 23、core 35、web 13、shell-electron 7，共 **78 项**。

## 打包

```powershell
pnpm -r build
cd packages/shell-electron
pnpm exec electron-builder --win
```

产物写入 `packages/shell-electron/release/`：

- `EasyLibrary-Setup-<version>.exe`（NSIS 安装版，支持自动更新）
- `EasyLibrary-portable-<version>.exe`（免安装版，需手动更新）
- `latest.yml` 与 `.blockmap`（更新清单与差分块）

## 发布与自动更新

1. 修改 `packages/shell-electron/electron-builder.yml` 的 `publish.owner` 为你的 GitHub 用户名或组织名；仓库名不是 `EasyLibrary` 时同步修改 `repo`。
2. 仓库对象格式必须是 **SHA-1**（GitHub 新建仓库默认）。若建库时选了 SHA-256，Actions 的 `actions/checkout` 会持续报 `couldn't find remote ref <sha>`，与本项目代码无关。
3. 确认根目录与四个子包的 `version` 完全一致。
4. 提交并推送与版本一致的 tag（轻量 tag 即可，tag 名必须与版本对应）：

```powershell
# 以当前版本 2.4.3 为例
git tag v2.4.3
git push origin v2.4.3
```

`.github/workflows/release.yml` 会校验版本一致性、执行类型检查与全部测试、构建并打包，再把 `latest.yml`、EXE 和 blockmap 上传到 Release。工作流使用 GitHub 内置 `GITHUB_TOKEN`，客户端不保存任何 token。

自动更新只识别高于当前安装版本的正式 Release；首个带更新能力的安装版需要手动安装一次。

## 数据与隐私

- 登录凭证经 `safeStorage` 加密保存在本机，退出登录时清除。
- 座位缓存、插座标注、收藏、设置和定时任务保存在本机 SQLite。
- 座位与预约请求仅发往学校图书馆系统；日志对 Cookie、token、密码等字段脱敏。
- 仓库不含任何真实凭证、数据库或运行日志。

## 许可证

本项目采用 **MIT** 许可证，全文见根目录 [`LICENSE`](./LICENSE) 文件。

Copyright (c) 2026 Brocat2000

MIT 是宽松许可：允许使用、复制、修改、合并、发布、分发、再许可和销售，但必须在副本或实质性部分中保留版权声明与许可声明，且软件按“原样”提供、不附带任何担保。

需要说明的是，`LICENSE` 只约束代码本身的使用；上文“使用约定”中的访问频率承诺与禁止抢座脚本属于项目倡导的社区规范，不构成 MIT 之外的法律附加条款。