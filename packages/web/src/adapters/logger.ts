import type { ElectronBridge, LoggerPort, LogLevel } from "@easylibary/shared";

/** 桌面形态：经 IPC 交主进程 electron-log 统一落文件（主进程再脱敏） */
class IpcLogger implements LoggerPort {
  constructor(private readonly bridge: ElectronBridge) {}

  private send(level: LogLevel, args: unknown[]): void {
    this.bridge.logger.log(level, args);
  }

  debug(...args: unknown[]): void {
    this.send("debug", args);
  }
  info(...args: unknown[]): void {
    this.send("info", args);
  }
  warn(...args: unknown[]): void {
    this.send("warn", args);
  }
  error(...args: unknown[]): void {
    this.send("error", args);
  }
}

/** 浏览器形态：直接输出到控制台 */
class ConsoleLogger implements LoggerPort {
  debug(...args: unknown[]): void {
    console.debug(...args);
  }
  info(...args: unknown[]): void {
    console.info(...args);
  }
  warn(...args: unknown[]): void {
    console.warn(...args);
  }
  error(...args: unknown[]): void {
    console.error(...args);
  }
}

/** 按形态创建渲染层 logger */
export function createWebLogger(bridge: ElectronBridge | null | undefined): LoggerPort {
  return bridge ? new IpcLogger(bridge) : new ConsoleLogger();
}
