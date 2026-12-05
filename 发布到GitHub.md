# 发布到 GitHub（v2.4.0）

这份目录已是可提交状态：不含依赖、构建产物、数据库、日志与登录凭证。下面按顺序执行即可。

## 1. 安装 Git

```powershell
winget install --id Git.Git -e
```

安装后关闭并重新打开终端，执行 `git --version` 应显示版本号。

## 2. 修改更新源

编辑 `packages/shell-electron/electron-builder.yml`：

```yaml
publish:
  - provider: github
    owner: 你的GitHub用户名或组织名
    repo: EasyLibrary
    releaseType: release
```

仓库名不是 `EasyLibrary` 时，同步修改 `repo`。

## 3. 创建公开仓库

打开 `https://github.com/new`：

- 仓库名：`EasyLibrary`
- 可见性：**Public**
- 不勾选 README、.gitignore、License（本地已有）

> 自动更新按公开仓库设计，私有仓库需要另行设计认证方案，不能把 token 打进客户端。

## 4. 首次提交

在本目录执行：

```powershell
git init
git add .
git status
```

确认暂存区**没有**以下内容：`auth.json`、`credential.enc`、`seats.db*`、`logs/`、`node_modules/`、`out/`、`dist/`、`release*/`。

```powershell
git commit -m "feat: EasyLibrary v2.4.0"
git branch -M main
git remote add origin https://github.com/Brocat2000/EasyLibrary.git
git push -u origin main
```

## 5. 打 tag 触发发布

```powershell
git tag -a v2.4.0 -m "EasyLibrary v2.4.0"
git push origin v2.4.0
```

工作流 `.github/workflows/release.yml` 会自动：校验五个 package 版本与 tag 一致 → 类型检查 → 全部测试 → 构建 → 打包 → 上传 `latest.yml`、`EasyLibrary-Setup-2.4.0.exe`、blockmap 到 Release。

无需手动创建 Secret，使用内置 `GITHUB_TOKEN`。

## 6. 验收清单

- Actions 中 `build` 任务成功，Release 页面出现 `v2.4.0`。
- Release 资产包含：`EasyLibrary-Setup-2.4.0.exe`、`.exe.blockmap`、`latest.yml`、`EasyLibrary-portable-2.4.0.exe`。
- 下载安装版并安装，打开“软件信息 → 软件更新”，状态应为“已是最新版本”。
- 之后发布 `2.4.1` 或 `2.5.0` 时，旧版应能“检查 → 下载 → 重启安装”，这是完整的自动升级验收。

## 7. 常见问题

- **Windows 提示未知发布者**：未配置代码签名证书，属预期行为，不影响 SHA512 校验。
- **更新检查报 404**：仓库未公开、`owner/repo` 写错，或尚未发布正式 Release。
- **免安装版不提示更新**：设计如此，需手动从 Releases 下载。
- **tag 推送失败**：确认 tag 与 `shell-electron/package.json` 版本完全一致（`v2.4.0` ↔ `2.4.0`）。