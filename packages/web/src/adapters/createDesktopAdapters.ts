import type {
  AuthPort,
  Credential,
  ElectronBridge,
  NotificationPort,
  Result,
  SchedulerPort,
  StoragePort,
} from "@easylibary/shared";

/**
 * 桌面形态认证适配器：登录走主进程 SSO 子窗口；dev 下页面仍经 Vite proxy 发请求，
 * 而 Chromium 禁止 fetch 手动设置 Cookie，故把主进程返回的 Cookie 同步到 document.cookie。
 */
class IpcAuthAdapter implements AuthPort {
  constructor(private readonly bridge: ElectronBridge) {
    // 渲染进程重载后，若主进程仍持有凭证，重新把 Cookie 写回 document 供 proxy 携带
    void this.restoreCookies();
  }

  private async restoreCookies(): Promise<void> {
    const cred = await this.bridge.auth.getCredential();
    if (cred) this.syncCookies(cred.cookie);
  }

  async login(): Promise<Result<{ name?: string }>> {
    const result = await this.bridge.auth.login();
    if (result.code === 0) {
      const cred = await this.bridge.auth.getCredential();
      if (cred) this.syncCookies(cred.cookie);
    }
    return result;
  }

  async logout(): Promise<void> {
    const cred = await this.bridge.auth.getCredential();
    if (cred) this.clearCookies(cred.cookie);
    await this.bridge.auth.logout();
  }

  getCredential(): ReturnType<AuthPort["getCredential"]> {
    return this.bridge.auth.getCredential();
  }

  isLoggedIn(): ReturnType<AuthPort["isLoggedIn"]> {
    return this.bridge.auth.isLoggedIn();
  }

  onCredentialChange(cb: (credential: Credential | null) => void): void {
    void this.bridge.auth.onCredentialChange(cb);
  }

  private syncCookies(cookie: string): void {
    const pairs = cookie
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const pair of pairs) {
      document.cookie = `${pair}; path=/; max-age=86400; SameSite=Lax`;
    }
  }

  private clearCookies(cookie: string): void {
    const names = cookie
      .split(";")
      .map((s) => s.trim().split("=")[0])
      .filter(Boolean);
    for (const name of names) {
      document.cookie = `${name}=; path=/; max-age=0`;
    }
  }
}

/** 桌面通知适配器：IPC 异步调用，端口侧保持同步 fire-and-forget */
class IpcNotificationAdapter implements NotificationPort {
  constructor(private readonly bridge: ElectronBridge) {}

  show(input: Parameters<NotificationPort["show"]>[0]): void {
    void this.bridge.notification.show(input);
  }
}

export interface DesktopPorts {
  storage: StoragePort;
  auth: AuthPort;
  notification: NotificationPort;
  scheduler: SchedulerPort;
}

/** 基于 contextBridge 暴露的 IPC 桥组装四个桌面端口 */
export function createDesktopAdapters(bridge: ElectronBridge): DesktopPorts {
  return {
    storage: bridge.storage,
    auth: new IpcAuthAdapter(bridge),
    notification: new IpcNotificationAdapter(bridge),
    scheduler: bridge.scheduler,
  };
}
