import type { AuthPort, Credential } from "./AuthPort";
import type { NotificationInput } from "./NotificationPort";
import type { SchedulerPort } from "./SchedulerPort";
import type { StoragePort } from "./StoragePort";
import type { LogLevel } from "./LoggerPort";
import type { ScheduledJob } from "../models/scheduledJob";
import type { UpdateState } from "../models/update";

/**
 * Electron 主进程经 contextBridge 暴露到渲染层的 IPC 桥原始形状。
 * 所有方法经 IPC 传输、均为异步；渲染侧再用适配器规整为对应的 *Port 接口。
 */
export interface ElectronBridge {
  isDesktop: true;
  storage: {
    getTags: StoragePort["getTags"];
    upsertTags: StoragePort["upsertTags"];
    resetTags: StoragePort["resetTags"];
    getFavorites: StoragePort["getFavorites"];
    addFavorite: StoragePort["addFavorite"];
    removeFavorite: StoragePort["removeFavorite"];
    reorderFavorites: StoragePort["reorderFavorites"];
    getSetting: StoragePort["getSetting"];
    setSetting: StoragePort["setSetting"];
    getScheduledJob: StoragePort["getScheduledJob"];
    createScheduledJob: StoragePort["createScheduledJob"];
    updateScheduledJob: StoragePort["updateScheduledJob"];
    clearScheduledJobHistory: StoragePort["clearScheduledJobHistory"];
  };
  auth: {
    login: AuthPort["login"];
    logout: AuthPort["logout"];
    getCredential: AuthPort["getCredential"];
    isLoggedIn: AuthPort["isLoggedIn"];
    /** 订阅主进程凭证变化，返回取消订阅函数（替代端口的回调式注册） */
    onCredentialChange(cb: (c: Credential | null) => void): () => void;
  };
  notification: {
    show(input: NotificationInput): Promise<void>;
  };
  scheduler: {
    schedule: SchedulerPort["schedule"];
    cancel: SchedulerPort["cancel"];
    exists: SchedulerPort["exists"];
    /** 订阅主进程到点触发事件，返回取消订阅函数 */
    onTrigger(cb: (job: ScheduledJob) => void): () => void;
  };
  updater: {
    check(): Promise<UpdateState>;
    download(): Promise<UpdateState>;
    install(): Promise<void>;
    getState(): Promise<UpdateState>;
    /** 订阅更新状态变化，返回取消订阅函数 */
    onState(cb: (state: UpdateState) => void): () => void;
  };
  /** 渲染层日志经 IPC 交主进程统一落文件（主进程再做一次脱敏兜底） */
  logger: {
    log(level: LogLevel, args: unknown[]): void;
  };
}

declare global {
  interface Window {
    easylibary?: ElectronBridge;
  }
}
