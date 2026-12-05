import { AppContainer } from "@easylibary/core";
import type { ElectronBridge, LoggerPort } from "@easylibary/shared";
import { createUiState } from "./uiState";
import { $ } from "./utils/dom";
import { AppController, type RenderHooks } from "./AppController";
import { renderGrid } from "./views/gridView";
import { renderFavs } from "./views/favoritesView";
import { renderDayChips } from "./views/dayChips";
import { renderPlanView, hidePlanFloats } from "./views/planView";
import { switchView } from "./views/viewSwitcher";
import { bindReserveSheet } from "./views/reserveDialog";
import { bindPlanReserveDialog } from "./views/planReserveDialog";
import { bindMapDialog, openMap } from "./views/mapDialog";
import { bindSettingsDialog, openSettings } from "./views/settingsDialog";
import { bindJobDialog, openJob } from "./views/jobDialog";
import { bindInfoDialog, initInfoDialog } from "./views/infoDialog";
import { bindUpdatePanel } from "./views/updateView";
import { maybeShowClosedNotice } from "./views/closedNotice";
import { IndexedDbStorageAdapter } from "./adapters/IndexedDbStorageAdapter";
import { BrowserAuthAdapter } from "./adapters/BrowserAuthAdapter";
import { BrowserNotificationAdapter } from "./adapters/BrowserNotificationAdapter";
import { BrowserSchedulerAdapter } from "./adapters/BrowserSchedulerAdapter";
import { createDesktopAdapters } from "./adapters/createDesktopAdapters";
import { createWebLogger } from "./adapters/logger";

function bootstrap(): void {
  // Electron 桌面形态：主进程经 contextBridge 注入 easylibary；否则用浏览器适配器
  const bridge = window.easylibary;
  const isDesktop = !!bridge;
  const ports = isDesktop
    ? createDesktopAdapters(bridge)
    : {
        storage: new IndexedDbStorageAdapter(),
        auth: new BrowserAuthAdapter(),
        notification: new BrowserNotificationAdapter(),
        scheduler: new BrowserSchedulerAdapter(),
      };

  const logger = createWebLogger(bridge);

  // 桌面形态经自定义协议 el:// 由主进程转发（无 CORS）；浏览器形态用空串走 Vite proxy
  const app = new AppContainer({
    storage: ports.storage,
    auth: ports.auth,
    notification: ports.notification,
    scheduler: ports.scheduler,
    logger,
    apiBase: isDesktop ? "el://easylib" : "",
  });

  const state = createUiState(new Date());
  let controller: AppController;
  const hooks: RenderHooks = {
    grid: () => renderGrid(controller),
    plan: () => void renderPlanView(controller),
    favs: () => renderFavs(controller),
    my: () => void controller.loadMy(),
    dayChips: () => renderDayChips(controller),
  };
  controller = new AppController(app, state, hooks);

  bindEvents(controller, bridge);
  bindSchedulerTrigger(controller, bridge);
  void init(controller, logger);
}

/** 桌面形态：监听主进程到点触发，执行一键选座并回写状态 */
function bindSchedulerTrigger(
  controller: AppController,
  bridge: ElectronBridge | undefined,
): void {
  if (!bridge) return; // 浏览器形态无跨进程定时触发
  bridge.scheduler.onTrigger((job) => {
    void controller.runScheduledJob(job);
  });
}

function bindEvents(
  controller: AppController,
  bridge: ElectronBridge | undefined,
): void {
  const { state } = controller;

  // 视图切换
  $("#viewSeg").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>(".seg-btn");
    if (b) switchView(controller, b.dataset.view as "grid" | "plan");
  });

  // 筛选
  $("#filterSeg").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>(".seg-btn");
    if (!b) return;
    state.filter = b.dataset.filter as typeof state.filter;
    document.querySelectorAll("#filterSeg .seg-btn").forEach((x) =>
      x.classList.toggle("active", x === b),
    );
    renderGrid(controller);
  });

  // 区域下拉
  $("#roomSelect").addEventListener("change", (e) => {
    state.roomId = (e.target as HTMLSelectElement).value;
    void controller.loadSeats();
  });

  // 时间变化
  ["timeStart", "timeEnd"].forEach((id) => {
    $("#" + id).addEventListener("change", () => controller.loadSeats());
  });

  $("#btnLogin").onclick = () => controller.doLogin();
  $("#btnLogout").onclick = () => controller.doLogout();
  $("#btnRefresh").onclick = () => {
    void controller.loadSeats();
    void controller.loadMy();
  };
  $("#btnFoldAll").onclick = () => controller.toggleFoldAll();
  $("#btnMap").onclick = () => openMap(controller);
  $("#btnSettings").onclick = () => openSettings(controller);
  $("#btnJob").onclick = () => openJob(controller);
  $("#btnOneClick").onclick = () => controller.oneClickPick();

  // 调试
  $("#btnDebug").onclick = () => {
    $("#debugBody").textContent = JSON.stringify(state.lastRaw, null, 2).slice(
      0,
      20000,
    );
    $("#debugPanel").classList.remove("hidden");
  };
  $("#debugClose").onclick = () => $("#debugPanel").classList.add("hidden");

  // 弹窗绑定
  bindReserveSheet(controller);
  bindPlanReserveDialog(controller);
  bindMapDialog(controller);
  bindSettingsDialog(controller);
  bindJobDialog(controller);
  bindInfoDialog(controller);
  bindUpdatePanel(bridge);

  // 点菜单外部关闭座位操作菜单
  document.addEventListener("click", (e) => {
    if (!(e.target as HTMLElement).closest("#seatMenu")) hidePlanFloats();
  });
  window.addEventListener("scroll", () => hidePlanFloats(), true);
  window.addEventListener("resize", () => hidePlanFloats());
}

async function init(
  controller: AppController,
  logger: LoggerPort,
): Promise<void> {
  const { state } = controller;

  // 默认时间窗口
  const [s, e] = controller.defaultWindow();
  controller.syncTimeInputs(
    s.getHours() * 60 + s.getMinutes(),
    e.getHours() * 60 + e.getMinutes(),
  );
  controller.applyWindow();
  renderDayChips(controller);
  await initInfoDialog(controller);
  await maybeShowClosedNotice(controller, logger);

  await controller.loadTags();

  const loggedIn = await controller.checkStatus();
  if (!loggedIn) {
    renderGrid(controller);
    return;
  }

  try {
    await controller.loadRooms();
    await controller.loadFavs();
    await controller.loadSeats();
    await controller.loadMy();
    if (state.viewMode === "plan") switchView(controller, "plan");
  } catch {
    state.lastRaw = "初始化失败";
    $("#rooms").innerHTML =
      '<div class="placeholder">初始化失败，请点右上角「刷新」重试</div>';
  }
}

window.addEventListener("error", (e) => {
  console.error(e.error ?? e.message);
});
window.addEventListener("unhandledrejection", (e) => {
  console.error(e.reason);
});

bootstrap();
