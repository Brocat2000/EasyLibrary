import { app, BrowserWindow, ipcMain } from "electron";
import { autoUpdater } from "electron-updater";
import type {
  UpdateInfo as SharedUpdateInfo,
  UpdateState,
} from "@easylibary/shared";
import { mainLogger } from "./logger";

let state: UpdateState = {
  currentVersion: app.getVersion(),
  status: "idle",
};
let initialized = false;

function isPortableBuild(): boolean {
  return Boolean(
    process.env.PORTABLE_EXECUTABLE_DIR || process.env.PORTABLE_EXECUTABLE_FILE,
  );
}

function canUseAutoUpdater(): boolean {
  return app.isPackaged && !isPortableBuild();
}

function errorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (/\b404\b/.test(raw)) {
    return "无法访问 GitHub Releases（404）。请确认仓库公开、owner/repo 配置正确，并已发布正式版本";
  }
  if (/\b(401|403)\b/.test(raw)) {
    return "GitHub 拒绝了更新请求（401/403）。请检查仓库访问权限与网络限制";
  }
  if (
    /timeout|ETIMEDOUT|ECONNRESET|ENOTFOUND|ENETUNREACH|ERR_CONNECTION_|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED|ERR_SSL_|CERT_/i.test(
      raw,
    )
  ) {
    return "网络连接失败，请检查网络或 GitHub 访问情况后重试";
  }
  const firstLine = raw.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
  return firstLine ? firstLine.slice(0, 200) : "更新操作失败";
}

function formatReleaseNotes(notes: unknown): string | undefined {
  if (typeof notes === "string") return notes;
  if (Array.isArray(notes)) {
    return notes
      .map((item) => {
        if (typeof item !== "object" || item === null) return String(item);
        const record = item as Record<string, unknown>;
        return `${String(record.version ?? "")}: ${String(record.note ?? "")}`;
      })
      .join("\n");
  }
  return undefined;
}

function toSharedInfo(info: {
  version: string;
  releaseDate?: string;
  releaseNotes?: unknown;
}): SharedUpdateInfo {
  return {
    version: info.version,
    releaseDate: info.releaseDate,
    releaseNotes: formatReleaseNotes(info.releaseNotes),
  };
}

function emitState(): void {
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send("update:stateChanged", state);
  }
}

function patchState(patch: Partial<UpdateState>): void {
  state = { ...state, ...patch };
  emitState();
}

function bindUpdaterEvents(): void {
  autoUpdater.logger = {
    info: (message) => mainLogger.info(message),
    warn: (message) => mainLogger.warn(message),
    error: (message) => mainLogger.error("更新组件错误", { error: errorMessage(message) }),
    debug: (message) => mainLogger.debug(message),
  };
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => {
    patchState({ status: "checking", error: undefined, progress: undefined });
  });

  autoUpdater.on("update-available", (info) => {
    patchState({
      status: "available",
      info: toSharedInfo(info),
      error: undefined,
    });
  });

  autoUpdater.on("update-not-available", (info) => {
    patchState({
      status: "not-available",
      info: toSharedInfo(info),
      error: undefined,
    });
  });

  autoUpdater.on("download-progress", (progress) => {
    patchState({
      status: "downloading",
      progress: {
        percent: progress.percent,
        bytesPerSecond: progress.bytesPerSecond,
        total: progress.total,
        transferred: progress.transferred,
      },
    });
  });

  autoUpdater.on("update-downloaded", (info) => {
    patchState({
      status: "downloaded",
      info: toSharedInfo(info),
      progress: undefined,
    });
  });

  autoUpdater.on("error", (error) => {
    const message = errorMessage(error);
    mainLogger.error("自动更新失败", { error: message });
    patchState({ status: "error", error: message });
  });
}

export function initUpdateManager(): void {
  if (initialized) return;
  initialized = true;

  if (isPortableBuild()) {
    state = {
      ...state,
      status: "unsupported",
      error: "免安装版请前往 GitHub Releases 手动下载新版；自动更新请使用安装版",
    };
    return;
  }

  if (!canUseAutoUpdater()) {
    state = {
      ...state,
      status: "unsupported",
      error: "开发环境不检查更新，请使用打包后的安装版验证",
    };
    return;
  }

  bindUpdaterEvents();
}

export async function checkForUpdates(): Promise<UpdateState> {
  initUpdateManager();
  if (!canUseAutoUpdater()) return state;
  if (state.status === "checking" || state.status === "downloading") return state;

  try {
    await autoUpdater.checkForUpdates();
  } catch (error) {
    patchState({ status: "error", error: errorMessage(error) });
  }
  return state;
}

export async function downloadUpdate(): Promise<UpdateState> {
  initUpdateManager();
  if (!canUseAutoUpdater() || state.status !== "available") return state;

  try {
    patchState({ status: "downloading", error: undefined });
    await autoUpdater.downloadUpdate();
  } catch (error) {
    patchState({ status: "error", error: errorMessage(error) });
  }
  return state;
}

export async function installUpdate(): Promise<void> {
  initUpdateManager();
  if (!canUseAutoUpdater() || state.status !== "downloaded") return;
  autoUpdater.quitAndInstall(false, true);
}

export function getUpdateState(): UpdateState {
  return state;
}

export function registerUpdateIpc(): void {
  ipcMain.handle("update:check", () => checkForUpdates());
  ipcMain.handle("update:download", () => downloadUpdate());
  ipcMain.handle("update:install", () => installUpdate());
  ipcMain.handle("update:getState", () => getUpdateState());
}
