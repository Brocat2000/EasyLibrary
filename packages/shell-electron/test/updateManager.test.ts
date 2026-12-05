import { beforeEach, describe, expect, it, vi } from "vitest";

const harness = vi.hoisted(() => {
  const listeners = new Map<string, (payload?: unknown) => void>();
  const autoUpdater = {
    logger: null as unknown,
    autoDownload: true,
    autoInstallOnAppQuit: false,
    on: vi.fn((event: string, listener: (payload?: unknown) => void) => {
      listeners.set(event, listener);
      return autoUpdater;
    }),
    checkForUpdates: vi.fn(async () => null),
    downloadUpdate: vi.fn(async () => []),
    quitAndInstall: vi.fn(),
  };
  return {
    listeners,
    autoUpdater,
    app: { isPackaged: true, getVersion: () => "2.3.0" },
    ipcMain: { handle: vi.fn() },
    window: { webContents: { send: vi.fn() } },
    mainLogger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  };
});

vi.mock("electron", () => ({
  app: harness.app,
  BrowserWindow: { getAllWindows: () => [harness.window] },
  ipcMain: harness.ipcMain,
}));

vi.mock("electron-updater", () => ({ autoUpdater: harness.autoUpdater }));
vi.mock("../src/main/logger", () => ({ mainLogger: harness.mainLogger }));

function emit(event: string, payload?: unknown): void {
  harness.listeners.get(event)?.(payload);
}

async function loadManager() {
  return import("../src/main/updateManager");
}

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  harness.listeners.clear();
  harness.app.isPackaged = true;
  delete process.env.PORTABLE_EXECUTABLE_DIR;
  delete process.env.PORTABLE_EXECUTABLE_FILE;
  harness.autoUpdater.checkForUpdates.mockImplementation(async () => {
    emit("checking-for-update");
    emit("update-not-available", { version: "2.3.0" });
    return null;
  });
  harness.autoUpdater.downloadUpdate.mockImplementation(async () => {
    emit("download-progress", {
      percent: 100,
      bytesPerSecond: 1024,
      transferred: 100,
      total: 100,
    });
    emit("update-downloaded", { version: "2.4.0" });
    return [];
  });
});

describe("update manager", () => {
  it("完成检查、确认下载和重启安装状态闭环", async () => {
    harness.autoUpdater.checkForUpdates.mockImplementation(async () => {
      emit("checking-for-update");
      emit("update-available", {
        version: "2.4.0",
        releaseDate: "2026-12-04",
        releaseNotes: [{ version: "2.4.0", note: "GitHub 自动更新" }],
      });
      return null;
    });
    const manager = await loadManager();

    const available = await manager.checkForUpdates();
    expect(available.status).toBe("available");
    expect(available.info).toMatchObject({
      version: "2.4.0",
      releaseNotes: "2.4.0: GitHub 自动更新",
    });
    expect(harness.autoUpdater.autoDownload).toBe(false);

    const downloaded = await manager.downloadUpdate();
    expect(harness.autoUpdater.downloadUpdate).toHaveBeenCalledTimes(1);
    expect(downloaded.status).toBe("downloaded");
    expect(downloaded.progress).toBeUndefined();

    await manager.installUpdate();
    expect(harness.autoUpdater.quitAndInstall).toHaveBeenCalledWith(false, true);
  });

  it("无新版时保持 not-available，且不能越权下载或安装", async () => {
    const manager = await loadManager();
    const state = await manager.checkForUpdates();
    expect(state.status).toBe("not-available");

    await manager.downloadUpdate();
    await manager.installUpdate();
    expect(harness.autoUpdater.downloadUpdate).not.toHaveBeenCalled();
    expect(harness.autoUpdater.quitAndInstall).not.toHaveBeenCalled();
  });

  it("检查中不会重复发起检查", async () => {
    harness.autoUpdater.checkForUpdates.mockImplementation(async () => {
      emit("checking-for-update");
      return null;
    });
    const manager = await loadManager();
    await manager.checkForUpdates();
    await manager.checkForUpdates();
    expect(harness.autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);
  });

  it("404 错误转成简洁提示，不透出 HTTP 头或 Cookie", async () => {
    harness.autoUpdater.checkForUpdates.mockImplementation(async () => {
      throw new Error('404\nHeaders: {"set-cookie":["secret-session"]}');
    });
    const manager = await loadManager();
    const state = await manager.checkForUpdates();
    expect(state.status).toBe("error");
    expect(state.error).toContain("确认仓库公开");
    expect(state.error).not.toContain("secret-session");
    expect(state.error).not.toContain("Headers");

    const logger = harness.autoUpdater.logger as { error: (message: unknown) => void };
    logger.error(new Error('404\nHeaders: {"set-cookie":["secret-session"]}'));
    const loggedErrors = JSON.stringify(harness.mainLogger.error.mock.calls);
    expect(loggedErrors).toContain("确认仓库公开");
    expect(loggedErrors).not.toContain("secret-session");
    expect(loggedErrors).not.toContain("Headers");
  });

  it("Chromium 网络错误码转成中文提示", async () => {
    harness.autoUpdater.checkForUpdates.mockImplementation(async () => {
      throw new Error("net::ERR_CONNECTION_RESET");
    });
    const manager = await loadManager();
    const state = await manager.checkForUpdates();
    expect(state.status).toBe("error");
    expect(state.error).toBe("网络连接失败，请检查网络或 GitHub 访问情况后重试");
  });

  it("开发版不连接 electron-updater", async () => {
    harness.app.isPackaged = false;
    const manager = await loadManager();
    const state = await manager.checkForUpdates();
    expect(state.status).toBe("unsupported");
    expect(state.error).toContain("开发环境");
    expect(harness.autoUpdater.checkForUpdates).not.toHaveBeenCalled();
  });

  it("portable 免安装版只提示手动下载", async () => {
    process.env.PORTABLE_EXECUTABLE_DIR = "C:\\Temp\\EasyLibrary";
    const manager = await loadManager();
    const state = await manager.checkForUpdates();
    expect(state.status).toBe("unsupported");
    expect(state.error).toContain("手动下载");
    expect(harness.autoUpdater.checkForUpdates).not.toHaveBeenCalled();
  });
});
