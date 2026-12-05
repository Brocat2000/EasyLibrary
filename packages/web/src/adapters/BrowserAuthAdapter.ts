import type {
  AuthPort,
  Credential,
  Result,
} from "@easylibary/shared";

const CREDENTIAL_KEY = "easylibary-credential";

/**
 * 浏览器形态 AuthPort：登录通过导入本地 auth.json 完成（过渡方案）。
 * 凭证暂存 localStorage，M3 改用 Electron 原生安全存储。
 */
export class BrowserAuthAdapter implements AuthPort {
  private credential: Credential | null;
  private readonly listeners = new Set<(c: Credential | null) => void>();

  constructor() {
    this.credential = this.load();
    // 刷新后 document.cookie 可能已丢失，用持久化凭证重新写入
    if (this.credential) this.syncCookies(this.credential);
  }

  async login(): Promise<Result<{ name?: string }>> {
    const imported = await this.pickAuthFile();
    if (!imported) {
      return { code: -1, message: "已取消导入", data: {} };
    }
    this.credential = imported;
    this.persist();
    this.syncCookies(imported);
    this.emit();
    return {
      code: 0,
      message: "",
      data: { name: imported.trueName },
    };
  }

  async logout(): Promise<void> {
    this.clearCookies();
    this.credential = null;
    localStorage.removeItem(CREDENTIAL_KEY);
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

  private pickAuthFile(): Promise<Credential | null> {
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json,application/json";
      // 挂到隐藏容器：真实用户仍由 click() 弹出系统选择框；
      // 同时让元素留在文档内，可被标准 setInputFiles 自动化驱动。
      let holder = document.getElementById("__auth_file_holder");
      if (!holder) {
        holder = document.createElement("div");
        holder.id = "__auth_file_holder";
        holder.style.display = "none";
        document.body.appendChild(holder);
      }
      holder.appendChild(input);
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return resolve(null);
        try {
          const data = JSON.parse(await file.text()) as Record<string, unknown>;
          if (typeof data.token !== "string" || typeof data.cookie !== "string") {
            resolve(null);
            return;
          }
          resolve({
            token: data.token,
            cookie: data.cookie,
            accNo: data.accNo as string | undefined,
            trueName: data.trueName as string | undefined,
            savedAt: data.savedAt as string | undefined,
          });
        } catch {
          resolve(null);
        }
      };
      input.click();
    });
  }

  private load(): Credential | null {
    try {
      const raw = localStorage.getItem(CREDENTIAL_KEY);
      return raw ? (JSON.parse(raw) as Credential) : null;
    } catch {
      return null;
    }
  }

  private persist(): void {
    if (this.credential) {
      localStorage.setItem(CREDENTIAL_KEY, JSON.stringify(this.credential));
    }
  }

  /**
   * 浏览器把 Cookie 列为禁止脚本在 fetch 中手动设置的请求头，而服务端实际靠
   * 会话 Cookie 鉴权（token 单独无效）。因此把凭证里的 Cookie 写入 document.cookie，
   * 让浏览器请求同源 /ic-web 时自动携带，再经 Vite proxy 转发到服务端。
   */
  private syncCookies(credential: Credential): void {
    const pairs = credential.cookie
      ? credential.cookie
          .split(";")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    for (const pair of pairs) {
      document.cookie = `${pair}; path=/; max-age=86400; SameSite=Lax`;
    }
  }

  /** 退出时按名称逐一过期清除（须在 this.credential 置空之前调用） */
  private clearCookies(): void {
    const names = this.credential?.cookie
      ? this.credential.cookie
          .split(";")
          .map((s) => s.trim().split("=")[0])
          .filter(Boolean)
      : [];
    for (const name of names) {
      document.cookie = `${name}=; path=/; max-age=0`;
    }
  }

  private emit(): void {
    for (const cb of this.listeners) cb(this.credential);
  }
}
