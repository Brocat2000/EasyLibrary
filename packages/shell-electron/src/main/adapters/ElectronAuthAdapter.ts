import { BrowserWindow, safeStorage, session } from "electron";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { AuthPort, Credential, Result } from "@easylibary/shared";

const SITE = "https://libzw.ustb.edu.cn";
const LOGIN_PARTITION = "persist:easylibary-sso";
const LOGIN_TIMEOUT_MS = 240_000;
const POLL_INTERVAL_MS = 1000;

interface StoredUserInfo {
  token?: string;
  accNo?: string;
  trueName?: string;
  userName?: string;
}

function formatStamp(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(
    d.getHours(),
  )}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/**
 * Electron 子窗口版 AuthPort：弹出独立 session 的 SSO 窗口供用户扫码，
 * 登录成功后从 sessionStorage 读取 userInfo（含 token）、从会话读取 libzw 域 Cookie。
 *
 * 凭证经 safeStorage 加密后持久化到 credentialPath（Windows 走 DPAPI），
 * 重启应用自动解密恢复；解密失败或加密后端不可用时优雅降级为未登录。
 */
export class ElectronAuthAdapter implements AuthPort {
  private credential: Credential | null = null;
  private readonly listeners = new Set<(c: Credential | null) => void>();
  private loginWindow: BrowserWindow | null = null;

  constructor(private readonly credentialPath: string) {}

  /** app ready 后、窗口加载前调用：从加密文件恢复凭证 */
  async loadPersisted(): Promise<void> {
    if (!existsSync(this.credentialPath)) return;
    try {
      if (!(await safeStorage.isAsyncEncryptionAvailable())) {
        // 无法安全解密，删除残留并保持未登录
        this.deletePersisted();
        return;
      }
      const encrypted = readFileSync(this.credentialPath);
      // 异步解密返回 { shouldReEncrypt, result }，明文在 result 字段
      const { result: plain } = await safeStorage.decryptStringAsync(encrypted);
      const parsed = JSON.parse(plain) as Credential;
      if (parsed && typeof parsed.token === "string" && typeof parsed.cookie === "string") {
        this.credential = parsed;
      } else {
        this.deletePersisted();
      }
    } catch {
      // 换机/系统账户变更/文件损坏导致解密或解析失败：降级为未登录并清理
      this.credential = null;
      this.deletePersisted();
    }
  }

  async login(): Promise<Result<{ name?: string }>> {
    if (this.loginWindow) {
      this.loginWindow.focus();
      return { code: -1, message: "登录窗口已打开", data: {} };
    }
    try {
      const cred = await this.runLoginWindow();
      this.credential = cred;
      await this.persist(cred);
      this.emit();
      return { code: 0, message: "", data: { name: cred.trueName } };
    } catch (e) {
      return {
        code: -1,
        message: e instanceof Error ? e.message : "登录失败",
        data: {},
      };
    } finally {
      this.loginWindow = null;
    }
  }

  async logout(): Promise<void> {
    await session.fromPartition(LOGIN_PARTITION).clearStorageData();
    this.credential = null;
    this.deletePersisted();
    this.emit();
  }

  async getCredential(): Promise<Credential | null> {
    return this.credential;
  }

  async isLoggedIn(): Promise<boolean> {
    return this.credential !== null;
  }

  onCredentialChange(cb: (c: Credential | null) => void): void {
    this.listeners.add(cb);
  }

  /** 加密并写入磁盘；加密后端不可用时仅保留内存态，不阻断登录 */
  private async persist(credential: Credential): Promise<void> {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return;
    const encrypted = await safeStorage.encryptStringAsync(
      JSON.stringify(credential),
    );
    writeFileSync(this.credentialPath, encrypted);
  }

  private deletePersisted(): void {
    rmSync(this.credentialPath, { force: true });
  }

  private runLoginWindow(): Promise<Credential> {
    return new Promise((resolve, reject) => {
      const win = new BrowserWindow({
        width: 1100,
        height: 800,
        title: "统一身份认证登录",
        autoHideMenuBar: true,
        webPreferences: {
          partition: LOGIN_PARTITION,
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
        },
      });
      this.loginWindow = win;

      let settled = false;
      let polling = false;

      const poll = setInterval(() => {
        if (polling || settled) return;
        polling = true;
        void win.webContents
          .executeJavaScript(
            "(() => { try { return JSON.parse(sessionStorage.getItem('userInfo')) } catch (e) { return null } })()",
            true,
          )
          .then((user: StoredUserInfo | null) => {
            if (user?.token && !settled) {
              settled = true;
              clearInterval(poll);
              clearTimeout(deadline);
              void this.buildCredential(win, user)
                .then((cred) => {
                  win.close();
                  resolve(cred);
                })
                .catch(reject);
            }
          })
          .catch(() => {
            // 跨域 SSO 导航期间脚本执行可能失败，忽略并继续轮询
          })
          .finally(() => {
            polling = false;
          });
      }, POLL_INTERVAL_MS);

      const deadline = setTimeout(() => {
        clearInterval(poll);
        if (!settled) {
          settled = true;
          win.close();
          reject(new Error("登录超时，请重试"));
        }
      }, LOGIN_TIMEOUT_MS);

      win.on("closed", () => {
        clearInterval(poll);
        clearTimeout(deadline);
        if (!settled) {
          settled = true;
          reject(new Error("已取消登录"));
        }
      });

      void win.loadURL(SITE);
    });
  }

  private async buildCredential(
    win: BrowserWindow,
    user: StoredUserInfo,
  ): Promise<Credential> {
    const cookies = await win.webContents.session.cookies.get({});
    const cookieStr = cookies
      .filter((c) => (c.domain || "").includes("libzw"))
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");
    return {
      token: user.token!,
      cookie: cookieStr,
      accNo: user.accNo,
      trueName: user.trueName || user.userName || "",
      savedAt: formatStamp(new Date()),
    };
  }

  private emit(): void {
    for (const cb of this.listeners) cb(this.credential);
  }
}
