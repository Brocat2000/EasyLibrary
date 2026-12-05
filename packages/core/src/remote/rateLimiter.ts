import type { Result } from "@easylibary/shared";

/** 延时（毫秒） */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 全局节流器：保证相邻真实请求间隔不小于 gapSeconds。
 * 用 Date.now() 计时，浏览器与 Node 均可用。
 */
export class RateLimiter {
  private lastCall = 0;

  constructor(private readonly gapSeconds: number) {}

  async throttle(): Promise<void> {
    const now = Date.now();
    const waitMs = this.gapSeconds * 1000 - (now - this.lastCall);
    if (waitMs > 0) await sleep(waitMs);
    this.lastCall = Date.now();
  }
}

/**
 * 是否为可重试的瞬时错误（限流/网络）。
 * 业务错误（含未登录）不重试，对齐 server.py _is_retryable_error。
 */
export function isRetryableError(result: Result<unknown>): boolean {
  if (result.code === 0) return false;
  if (result.code === -1) return true;
  const message = String(result.message ?? "");
  return (
    message.includes("频繁") ||
    message.includes("稍后") ||
    message.includes("重试")
  );
}
