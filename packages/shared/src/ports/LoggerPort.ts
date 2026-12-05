/** 日志级别 */
export type LogLevel = "debug" | "info" | "warn" | "error";

/**
 * 日志端口：core/web 只依赖该抽象，由壳层提供具体实现
 * （Electron 走主进程 electron-log 落文件，浏览器形态走 console）。
 */
export interface LoggerPort {
  debug(...args: unknown[]): void;
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
}

/** 空实现：未注入 logger 或测试环境兜底，不产生任何输出 */
export function createNullLogger(): LoggerPort {
  return {
    debug() {},
    info() {},
    warn() {},
    error() {},
  };
}
