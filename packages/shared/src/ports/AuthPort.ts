import type { Result } from "../models/common";

/** 登录凭证（仅本机存储，禁止外发） */
export interface Credential {
  token: string;
  cookie: string;
  accNo?: string;
  trueName?: string;
  savedAt?: string;
}

/** 登录与凭证端口 */
export interface AuthPort {
  /** 交互式登录：弹出 SSO 窗口/扫码 */
  login(): Promise<Result<{ name?: string }>>;
  logout(): Promise<void>;
  getCredential(): Promise<Credential | null>;
  isLoggedIn(): Promise<boolean>;
  /** 凭证变化（如过期）回调 */
  onCredentialChange(cb: (credential: Credential | null) => void): void;
}
