import { app, BrowserWindow, net, protocol, shell } from "electron";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { SITE, parseJobTime, type SchedulerPort, type StoragePort } from "@easylibary/shared";
import { ElectronAuthAdapter } from "./adapters/ElectronAuthAdapter";
import { ElectronNotificationAdapter } from "./adapters/ElectronNotificationAdapter";
import { MainProcessSchedulerAdapter } from "./adapters/MainProcessSchedulerAdapter";
import { SqliteStorageAdapter } from "./adapters/SqliteStorageAdapter";
import { registerIpc, type DesktopAdapters } from "./ipc/registerIpc";
import {
  checkForUpdates,
  initUpdateManager,
  registerUpdateIpc,
} from "./updateManager";
import { initLogger, mainLogger } from "./logger";

initLogger();

const isDev = !app.isPackaged;
// dev 下开放远程调试端口，便于经 CDP 自动化验证渲染窗口（生产不开启）
if (isDev) app.commandLine.appendSwitch("remote-debugging-port", "9222");

// 自定义协议：渲染进程经 el://easylib 发起请求，主进程转发到真实站点（无 CORS、不关闭 webSecurity）
// 必须在 app ready 之前注册特权
protocol.registerSchemesAsPrivileged([
  {
    scheme: "el",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

// 开屏最短展示时长，保证品牌画面不会一闪而过
const MIN_SPLASH_MS = 3000;

let adapters: DesktopAdapters | null = null;
let splash: BrowserWindow | null = null;
let mainWindow: BrowserWindow | null = null;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function resolveDbPath(): string {
  if (process.env.EASYLIBARY_DB) return process.env.EASYLIBARY_DB;
  if (isDev) {
    // __dirname: packages/shell-electron/out/main → 上溯四级到项目根
    return join(__dirname, "../../../../seats.db");
  }
  return join(app.getPath("userData"), "seats.db");
}

// 静态资源目录：dev 用包内 resources，prod 用打包后的 process.resourcesPath（M4 校准）
function resourcePath(file: string): string {
  const base = isDev ? join(__dirname, "../../resources") : process.resourcesPath;
  return join(base, file);
}

function createSplashWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 540,
    height: 300,
    frame: false,
    resizable: false,
    movable: true,
    center: true,
    backgroundColor: "#ffffff",
    icon: resourcePath("icon.ico"),
    webPreferences: { sandbox: true },
  });
  void win.loadFile(resourcePath("splash.html"));
  return win;
}

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: "EasyLibrary",
    icon: resourcePath("icon.ico"),
    backgroundColor: "#f5f7fb",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // 外部/新窗口链接交给系统浏览器，不在应用内开新窗
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http")) void shell.openExternal(url);
    return { action: "deny" };
  });

  if (isDev) {
    void win.loadURL("http://localhost:5173");
  } else {
    void win.loadFile(join(__dirname, "../../web/dist/index.html"));
  }
  return win;
}

/**
 * 启动恢复：重启后内存定时器丢失，从库中读取 pending 任务——
 * 执行时间仍在未来则重新注册定时器；已过期或时间非法则标记 failed，避免悬挂的 pending。
 */
async function restoreScheduledJobs(
  storage: StoragePort,
  scheduler: SchedulerPort,
): Promise<void> {
  const job = await storage.getScheduledJob();
  if (!job || job.status !== "pending" || job.id === undefined) return;

  const when = parseJobTime(job.runDate, job.runTime);
  if (!when) {
    mainLogger.warn("恢复定时任务：时间格式非法，标记失败", { taskName: job.taskName });
    await storage.updateScheduledJob(job.id, {
      status: "failed",
      message: "执行时间格式不正确，任务未能恢复",
    });
    return;
  }

  if (when.getTime() <= Date.now()) {
    mainLogger.warn("恢复定时任务：执行时间已过，标记失败", { taskName: job.taskName });
    await storage.updateScheduledJob(job.id, {
      status: "failed",
      message: "应用未在执行时间运行，任务已过期",
    });
    return;
  }

  const result = await scheduler.schedule(job);
  if (result.code !== 0) {
    mainLogger.error("恢复定时任务：重新调度失败", { message: result.message });
    await storage.updateScheduledJob(job.id, {
      status: "failed",
      message: result.message,
    });
    return;
  }
  mainLogger.info("恢复定时任务：已重新调度", { taskName: result.data.taskName });
}

// 单实例锁：避免多开
if (!app.requestSingleInstanceLock()) {
  mainLogger.warn("检测到已有实例，退出当前进程");
  app.quit();
} else {
  app.on("second-instance", () => {
    const wins = BrowserWindow.getAllWindows();
    if (wins.length) {
      if (wins[0].isMinimized()) wins[0].restore();
      wins[0].focus();
    }
  });

  app.whenReady().then(async () => {
    mainLogger.info("应用启动", { isDev, version: app.getVersion(), userData: app.getPath("userData") });
    const dbPath = resolveDbPath();
    // 首次启动：用户库不存在时，从出厂种子库复制（含 1193 条插座标注，无个人数据）
    if (!existsSync(dbPath)) {
      const seedPath = resourcePath("seed.db");
      if (existsSync(seedPath)) {
        mkdirSync(dirname(dbPath), { recursive: true });
        copyFileSync(seedPath, dbPath);
        mainLogger.info("从种子库初始化用户数据库", { dbPath });
      }
    }
    const storage = new SqliteStorageAdapter(dbPath);
    // 凭证经 safeStorage 加密存于 userData/credential.enc，启动时先解密恢复
    const credentialPath = join(app.getPath("userData"), "credential.enc");
    const auth = new ElectronAuthAdapter(credentialPath);
    try {
      await auth.loadPersisted();
      mainLogger.info("凭证恢复完成", { loggedIn: await auth.isLoggedIn() });
    } catch (e) {
      mainLogger.error("凭证恢复失败", { error: e instanceof Error ? e.message : String(e) });
    }
    const notification = new ElectronNotificationAdapter();
    // 到点后经主窗口 webContents 通知渲染层执行选座（主进程保持薄，不直接写业务）
    const scheduler = new MainProcessSchedulerAdapter((job) => {
      mainLogger.info("定时任务到点，通知渲染层执行", { taskName: job.taskName });
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("scheduler:trigger", job);
      } else {
        mainLogger.error("主窗口不可用，无法触发定时任务", { taskName: job.taskName });
      }
    });
    adapters = { storage, auth, notification, scheduler };
    registerIpc(adapters);
    initUpdateManager();
    registerUpdateIpc();

    // el://easylib/ic-web/... → https://libzw.ustb.edu.cn/ic-web/...
    // net 在主进程发起，不受站点 CORS 限制；鉴权 Cookie 由主进程注入（见下）
    protocol.handle("el", async (request) => {
      const url = new URL(request.url);
      const target = `${SITE}${url.pathname}${url.search}`;

      // Cookie 是 forbidden header，渲染进程无法手动透传（会被 Chromium 剥离），
      // 改由主进程从凭证注入；net.fetch 不受 forbidden-header 限制
      const headers = new Headers(request.headers);
      const credential = await auth.getCredential();
      if (credential?.cookie) headers.set("Cookie", credential.cookie);
      if (credential?.token) headers.set("token", credential.token);

      const init: RequestInit = { method: request.method, headers, redirect: "follow" };
      // 转发请求体：request.body 是 ReadableStream，直接塞进 Request 会要求 duplex:"half"，
      // 且流式转发易出错；这里先读成 ArrayBuffer（预约类请求体都是小 JSON），再交给 net.fetch
      if (request.method !== "GET" && request.method !== "HEAD") {
        init.body = await request.arrayBuffer();
      }
      try {
        const response = await net.fetch(new Request(target, init));
        mainLogger.debug("协议转发", { method: request.method, path: url.pathname, status: response.status });
        return response;
      } catch (e) {
        mainLogger.error("协议转发失败", { path: url.pathname, error: e instanceof Error ? e.message : String(e) });
        throw e;
      }
    });

    // 先显示开屏，主窗口在后台加载，就绪且满 1 秒后再切换
    splash = createSplashWindow();
    const startedAt = Date.now();
    const win = createWindow();
    mainWindow = win;

    await new Promise<void>((resolve) =>
      win.once("ready-to-show", () => resolve())
    );
    const remaining = MIN_SPLASH_MS - (Date.now() - startedAt);
    if (remaining > 0) await sleep(remaining);

    win.show();
    splash?.close();
    splash = null;

    // 重启后内存定时器丢失：从库中恢复 pending，未来则重新调度，过期则标 failed
    await restoreScheduledJobs(storage, scheduler);
    // 启动后静默检查 GitHub Releases；发现新版本后由用户确认下载，不自动占用流量
    void checkForUpdates();

    app.on("activate", () => {
      if (!BrowserWindow.getAllWindows().length) {
        const win = createWindow();
        win.once("ready-to-show", () => win.show());
      }
    });
  });

  app.on("before-quit", () => {
    mainLogger.info("应用退出，释放资源");
    if (adapters) {
      adapters.scheduler.dispose();
      adapters.storage.close();
      adapters = null;
    }
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
