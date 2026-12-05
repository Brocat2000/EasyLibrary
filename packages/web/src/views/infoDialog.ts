import type { AppController } from "../AppController";
import {
  CURRENT_VERSION,
  INFO_TAB_ORDER,
  OPEN_SOURCE_ITEMS,
  getDefaultInfoCopy,
  mergeInfoCopy,
  parseInfoOverrides,
  type InfoCopy,
  type InfoOverrides,
  type InfoTabCopy,
  type InfoTabId,
} from "./infoContent";
import { $, closeSheet, escapeHtml, openSheet, toast } from "../utils/dom";

const SETTING_KEY = "info_copy_overrides";

let currentTab: InfoTabId = "about";
let overrides: InfoOverrides = {};
let copy: InfoCopy = getDefaultInfoCopy();
let loaded = false;
let editing = false;

async function ensureLoaded(controller: AppController): Promise<void> {
  if (loaded) return;
  const raw = await controller.app.settings.get(SETTING_KEY);
  overrides = parseInfoOverrides(raw);
  copy = mergeInfoCopy(overrides);
  loaded = true;
  syncFooter();
}

function syncFooter(): void {
  $("#infoFooterNote").textContent = copy.footerNote;
  $("#infoVersion").textContent = CURRENT_VERSION;
  $("#infoVersionText").textContent =
    `${CURRENT_VERSION} · 本页文案可通过“调整文案”维护`;
}

function renderTabs(): void {
  $("#infoTabs").innerHTML = INFO_TAB_ORDER.map((id) => `
    <button
      type="button"
      class="info-tab ${id === currentTab ? "active" : ""}"
      data-tab="${id}"
    >${escapeHtml(copy.tabs[id].label)}</button>
  `).join("");
}

function renderLicenseTable(): string {
  const rows = OPEN_SOURCE_ITEMS.map((item) => `
    <tr>
      <td><a href="${item.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.name)}</a></td>
      <td>${escapeHtml(item.purpose)}</td>
      <td>${escapeHtml(item.license)}</td>
    </tr>
  `).join("");
  return `
    <div class="table-wrap">
      <table class="info-table">
        <thead>
          <tr><th>项目</th><th>用途</th><th>许可证</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

const URL_PATTERN = /https?:\/\/[^\s<>"'）)，。；、]+/g;

/** 正文先转义再识别网址，避免文案里的 HTML 被当作标签执行。 */
function linkifyBody(escaped: string): string {
  return escaped.replace(
    URL_PATTERN,
    (url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`,
  );
}

function renderContent(): void {
  const tab = copy.tabs[currentTab];
  $("#infoContent").innerHTML = `
    <h3>${escapeHtml(tab.title)}</h3>
    <div class="info-plain">${linkifyBody(escapeHtml(tab.body))}</div>
    ${currentTab === "licenses" ? renderLicenseTable() : ""}
  `;
}

function renderEditor(): void {
  const tab = copy.tabs[currentTab];
  ($("#editFooter") as HTMLTextAreaElement).value = copy.footerNote;
  ($("#editLabel") as HTMLInputElement).value = tab.label;
  ($("#editTitle") as HTMLInputElement).value = tab.title;
  ($("#editBody") as HTMLTextAreaElement).value = tab.body;
}

function setEditing(next: boolean): void {
  editing = next;
  $("#infoEditor").classList.toggle("hidden", !editing);
  $("#infoContent").classList.toggle("hidden", editing);
  $("#btnEditCopy").classList.toggle("hidden", editing);
  $("#saveCopy").classList.toggle("hidden", !editing);
  $("#cancelEditCopy").classList.toggle("hidden", !editing);
  $("#infoDone").classList.toggle("hidden", editing);
  if (editing) renderEditor();
}

function currentOverridesAfterEditing(): InfoOverrides | null {
  const footer = ($("#editFooter") as HTMLTextAreaElement).value.trim();
  const label = ($("#editLabel") as HTMLInputElement).value.trim();
  const title = ($("#editTitle") as HTMLInputElement).value.trim();
  const body = ($("#editBody") as HTMLTextAreaElement).value.trim();
  const defaults = getDefaultInfoCopy();

  if (!footer || !label || !title || !body) {
    toast("页脚、标签名称、标题和正文都不能为空", "error");
    return null;
  }

  const next: InfoOverrides = structuredClone(overrides);
  if (footer !== defaults.footerNote) next.footerNote = footer;
  else delete next.footerNote;

  next.tabs ??= {};
  const defaultTab = defaults.tabs[currentTab];
  const patch: Partial<InfoTabCopy> = {};
  if (label !== defaultTab.label) patch.label = label;
  if (title !== defaultTab.title) patch.title = title;
  if (body !== defaultTab.body) patch.body = body;
  if (Object.keys(patch).length) next.tabs[currentTab] = patch;
  else delete next.tabs[currentTab];
  if (!Object.keys(next.tabs).length) delete next.tabs;
  return next;
}

async function persist(controller: AppController, next: InfoOverrides): Promise<void> {
  overrides = next;
  await controller.app.settings.set(
    SETTING_KEY,
    JSON.stringify(overrides),
  );
  copy = mergeInfoCopy(overrides);
  syncFooter();
  renderTabs();
  renderContent();
  setEditing(false);
}

export async function openInfoDialog(controller: AppController): Promise<void> {
  await ensureLoaded(controller);
  renderTabs();
  renderContent();
  setEditing(false);
  openSheet($("#infoMask"));
}

export async function initInfoDialog(controller: AppController): Promise<void> {
  await ensureLoaded(controller);
}

export function bindInfoDialog(controller: AppController): void {
  $("#btnInfo").addEventListener("click", () => {
    void openInfoDialog(controller);
  });
  $("#infoClose").addEventListener("click", () => {
    closeSheet($("#infoMask"));
  });
  $("#infoDone").addEventListener("click", () => {
    closeSheet($("#infoMask"));
  });
  $("#infoTabs").addEventListener("click", (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>(".info-tab");
    if (!btn) return;
    currentTab = btn.dataset.tab as InfoTabId;
    renderTabs();
    if (editing) renderEditor();
    else renderContent();
  });
  $("#btnEditCopy").addEventListener("click", () => setEditing(true));
  $("#cancelEditCopy").addEventListener("click", () => {
    setEditing(false);
    renderContent();
  });
  $("#saveCopy").addEventListener("click", () => {
    const next = currentOverridesAfterEditing();
    if (next) void persist(controller, next);
  });
  $("#resetCurrentCopy").addEventListener("click", () => {
    const defaults = getDefaultInfoCopy();
    delete overrides.tabs?.[currentTab];
    copy = mergeInfoCopy(overrides);
    renderTabs();
    const tab = defaults.tabs[currentTab];
    ($("#editLabel") as HTMLInputElement).value = tab.label;
    ($("#editTitle") as HTMLInputElement).value = tab.title;
    ($("#editBody") as HTMLTextAreaElement).value = tab.body;
    toast("已载入当前标签默认内容，保存后生效");
  });
  $("#resetAllCopy").addEventListener("click", () => {
    overrides = {};
    copy = getDefaultInfoCopy();
    renderTabs();
    renderEditor();
    toast("已载入全部默认内容，保存后生效");
  });
}

export function infoDialogReady(): boolean {
  return loaded;
}
