import electronLog from "electron-log/main";
import { app } from "electron";
import { join } from "node:path";
import { redact, type LoggerPort, type LogLevel } from "@easylibary/shared";

const LOG_FORMAT = "{y}-{m}-{d} {h}:{i}:{s}.{ms} [{level}] {text}";

/** 初始化主进程 electron-log：控制台 + 文件双输出，文件按 1MB 轮转、分级、统一格式 */
export function initLogger(): void {
  electronLog.initialize({ preload: false });

  const file = electronLog.transports.file;
  file.resolvePathFn = () => join(app.getPath("userData"), "logs", "main.log");
  file.maxSize = 1024 * 1024; // 超过 1MB 归档为 main.old.log，再写新文件
  file.format = LOG_FORMAT;
  file.level = "debug"; // 文件保留全部级别，便于排查

  const consoleTransport = electronLog.transports.console;
  consoleTransport.format = LOG_FORMAT;
  consoleTransport.level = app.isPackaged ? "info" : "debug"; // dev 控制台看 debug
}

/** 写入前对对象参数脱敏，确保 token/cookie 等不进入日志 */
function write(level: LogLevel, args: unknown[]): void {
  const safe = args.map((arg) =>
    typeof arg === "object" && arg !== null ? redact(arg) : arg,
  );
  electronLog[level](...safe);
}

/** 主进程统一使用的 LoggerPort 实现 */
export const mainLogger: LoggerPort = {
  debug: (...args) => write("debug", args),
  info: (...args) => write("info", args),
  warn: (...args) => write("warn", args),
  error: (...args) => write("error", args),
};
