import { BrowserWindow, ipcMain } from "electron";
import type {
  Credential,
  FavoriteSeat,
  NotificationInput,
  PlugValue,
  ScheduledJob,
  SettingKey,
  TagUpsertMeta,
} from "@easylibary/shared";
import type { ElectronAuthAdapter } from "../adapters/ElectronAuthAdapter";
import type { ElectronNotificationAdapter } from "../adapters/ElectronNotificationAdapter";
import type { MainProcessSchedulerAdapter } from "../adapters/MainProcessSchedulerAdapter";
import type { SqliteStorageAdapter } from "../adapters/SqliteStorageAdapter";
import { mainLogger } from "../logger";

export interface DesktopAdapters {
  storage: SqliteStorageAdapter;
  auth: ElectronAuthAdapter;
  notification: ElectronNotificationAdapter;
  scheduler: MainProcessSchedulerAdapter;
}

function assertObject(v: unknown, name: string): Record<string, unknown> {
  if (typeof v !== "object" || v === null) {
    throw new Error(`${name} 必须是对象`);
  }
  return v as Record<string, unknown>;
}

function assertString(v: unknown, name: string): string {
  if (typeof v !== "string") throw new Error(`${name} 必须是字符串`);
  return v;
}

function assertArray(v: unknown, name: string): unknown[] {
  if (!Array.isArray(v)) throw new Error(`${name} 必须是数组`);
  return v;
}

/** 注册全部 contextBridge IPC 通道，并对渲染进程入参做最小校验 */
export function registerIpc(adapters: DesktopAdapters): void {
  const { storage, auth, notification, scheduler } = adapters;

  // ---- 存储 ----------------------------------------------------------------
  ipcMain.handle("storage:getTags", () => storage.getTags());

  ipcMain.handle("storage:upsertTags", (_event, tags: unknown, meta: unknown) => {
    const safeTags = assertObject(tags, "tags") as Record<string, PlugValue>;
    const safeMeta = (meta ?? undefined) as TagUpsertMeta | undefined;
    return storage.upsertTags(safeTags, safeMeta);
  });

  ipcMain.handle("storage:resetTags", () => storage.resetTags());

  ipcMain.handle("storage:getFavorites", () => storage.getFavorites());

  ipcMain.handle("storage:addFavorite", (_event, seat: unknown) => {
    const safe = assertObject(seat, "seat") as unknown as FavoriteSeat;
    return storage.addFavorite(safe);
  });

  ipcMain.handle("storage:removeFavorite", (_event, devId: unknown) =>
    storage.removeFavorite(assertString(devId, "devId")),
  );

  ipcMain.handle("storage:reorderFavorites", (_event, ids: unknown) => {
    const safe = assertArray(ids, "ids") as string[];
    return storage.reorderFavorites(safe);
  });

  ipcMain.handle("storage:getSetting", (_event, key: unknown) =>
    storage.getSetting(assertString(key, "key") as SettingKey),
  );

  ipcMain.handle(
    "storage:setSetting",
    (_event, key: unknown, value: unknown) =>
      storage.setSetting(
        assertString(key, "key") as SettingKey,
        assertString(value, "value"),
      ),
  );

  ipcMain.handle("storage:getScheduledJob", () => storage.getScheduledJob());

  ipcMain.handle("storage:createScheduledJob", (_event, job: unknown) => {
    const safe = assertObject(job, "job") as unknown as ScheduledJob;
    return storage.createScheduledJob(safe);
  });

  ipcMain.handle(
    "storage:updateScheduledJob",
    (_event, id: unknown, patch: unknown) => {
      if (typeof id !== "number") throw new Error("id 必须是数字");
      const safePatch = assertObject(patch, "patch") as Partial<ScheduledJob>;
      return storage.updateScheduledJob(id, safePatch);
    },
  );

  ipcMain.handle("storage:clearScheduledJobHistory", () =>
    storage.clearScheduledJobHistory(),
  );

  // ---- 认证 ----------------------------------------------------------------
  ipcMain.handle("auth:login", () => auth.login());
  ipcMain.handle("auth:logout", () => auth.logout());
  ipcMain.handle("auth:getCredential", () => auth.getCredential());
  ipcMain.handle("auth:isLoggedIn", () => auth.isLoggedIn());

  // 主进程凭证变化 → 广播给所有渲染窗口
  auth.onCredentialChange((credential: Credential | null) => {
    for (const win of BrowserWindow.getAllWindows()) {
      win.webContents.send("auth:credentialChanged", credential);
    }
  });

  // ---- 通知 ----------------------------------------------------------------
  ipcMain.handle("notification:show", (_event, input: unknown) => {
    const safe = assertObject(input, "input") as unknown as NotificationInput;
    notification.show(safe);
  });

  // ---- 调度 ----------------------------------------------------------------
  ipcMain.handle("scheduler:schedule", (_event, job: unknown) => {
    const safe = assertObject(job, "job") as unknown as ScheduledJob;
    return scheduler.schedule(safe);
  });

  ipcMain.handle("scheduler:cancel", (_event, taskName: unknown) =>
    scheduler.cancel(assertString(taskName, "taskName")),
  );

  ipcMain.handle("scheduler:exists", (_event, taskName: unknown) =>
    scheduler.exists(assertString(taskName, "taskName")),
  );

  // ---- 日志（渲染层经 IPC 统一走主进程 electron-log，落盘前再脱敏兜底） ----
  ipcMain.handle("logger:log", (_event, level: unknown, args: unknown) => {
    const safeLevel = assertString(level, "level") as "debug" | "info" | "warn" | "error";
    const safeArgs = assertArray(args, "args");
    mainLogger[safeLevel](...safeArgs);
  });
}
