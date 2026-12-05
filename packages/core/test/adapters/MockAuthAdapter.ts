import type {
  AuthPort,
  Credential,
  Result,
} from "@easylibary/shared";

export interface MockAuthOptions {
  credential?: Credential | null;
  loginResult?: Result<{ name?: string }>;
}

/** 内存版 AuthPort，登录态与凭证可手动配置 */
export class MockAuthAdapter implements AuthPort {
  private credential: Credential | null;
  private readonly loginResult: Result<{ name?: string }>;
  private readonly listeners = new Set<(c: Credential | null) => void>();

  constructor(options: MockAuthOptions = {}) {
    this.credential = options.credential ?? null;
    this.loginResult = options.loginResult ?? {
      code: 0,
      message: "",
      data: { name: "测试用户" },
    };
  }

  async login(): Promise<Result<{ name?: string }>> {
    if (this.loginResult.code === 0) {
      this.credential = {
        token: "mock-token",
        cookie: "mock-cookie",
        trueName: "测试用户",
      };
      this.emit();
    }
    return this.loginResult;
  }

  async logout(): Promise<void> {
    this.credential = null;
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

  /** 测试辅助：直接设置凭证并通知 */
  setCredential(credential: Credential | null): void {
    this.credential = credential;
    this.emit();
  }

  private emit(): void {
    for (const cb of this.listeners) cb(this.credential);
  }
}
