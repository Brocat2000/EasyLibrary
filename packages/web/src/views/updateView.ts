import type { ElectronBridge, UpdateState, UpdateStatus } from "@easylibary/shared";
import { $ } from "../utils/dom";

function statusText(state: UpdateState): string {
  const version = state.info?.version ? ` ${state.info.version}` : "";
  const map: Record<UpdateStatus, string> = {
    idle: "准备就绪，可手动检查更新。",
    checking: "正在检查 GitHub Releases…",
    available: `发现新版本${version}，可开始下载。`,
    "not-available": "当前已是最新版本。",
    downloading: `正在下载更新：${Math.round(state.progress?.percent ?? 0)}%`,
    downloaded: `新版本${version} 已下载，重启后完成安装。`,
    unsupported: state.error ?? "当前环境不支持自动更新。",
    error: state.error ? `更新失败：${state.error}` : "更新失败。",
  };
  return map[state.status];
}

export function renderState(
  state: UpdateState,
  button: HTMLButtonElement,
  status: HTMLParagraphElement,
): void {
  status.textContent = statusText(state);
  button.disabled =
    state.status === "checking" ||
    state.status === "downloading" ||
    state.status === "unsupported";
  button.classList.toggle("btn-primary", state.status === "available" || state.status === "downloaded");
  button.classList.toggle("btn-ghost", state.status !== "available" && state.status !== "downloaded");

  if (state.status === "available") button.textContent = "开始下载";
  else if (state.status === "downloading") button.textContent = "下载中";
  else if (state.status === "downloaded") button.textContent = "重启安装";
  else if (state.status === "checking") button.textContent = "检查中";
  else if (state.status === "unsupported") button.textContent = "不可用";
  else button.textContent = "检查更新";
}

export function bindUpdatePanel(bridge: ElectronBridge | undefined): void {
  const panel = $("#updatePanel");
  if (!bridge) {
    panel.remove();
    return;
  }

  panel.classList.remove("hidden");
  const button = $("#btnCheckUpdate") as HTMLButtonElement;
  const status = $("#updateStatus") as HTMLParagraphElement;

  bridge.updater.onState((state) => renderState(state, button, status));

  button.addEventListener("click", async () => {
    const current = await bridge.updater.getState();
    if (current.status === "available") await bridge.updater.download();
    else if (current.status === "downloaded") await bridge.updater.install();
    else await bridge.updater.check();
  });

  void bridge.updater.getState().then((state) => {
    renderState(state, button, status);
  });
}
