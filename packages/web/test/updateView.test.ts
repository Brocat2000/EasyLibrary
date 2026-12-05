import { describe, expect, it } from "vitest";
import type { UpdateState, UpdateStatus } from "@easylibary/shared";
import { renderState } from "../src/views/updateView";

function createButton(): HTMLButtonElement {
  const classes = new Set<string>();
  return {
    disabled: false,
    textContent: "",
    classList: {
      toggle(name: string, force: boolean): void {
        if (force) classes.add(name);
        else classes.delete(name);
      },
      contains(name: string): boolean {
        return classes.has(name);
      },
    },
  } as unknown as HTMLButtonElement;
}

function createStatus(): HTMLParagraphElement {
  return { textContent: "" } as HTMLParagraphElement;
}

function stateWith(status: UpdateStatus): UpdateState {
  return {
    currentVersion: "2.3.0",
    status,
    info: { version: "2.4.0" },
    progress: status === "downloading"
      ? { percent: 42.6, bytesPerSecond: 1024, transferred: 42, total: 100 }
      : undefined,
    error: status === "unsupported" ? "开发环境不检查更新" : undefined,
  };
}

describe("update view", () => {
  it.each([
    ["idle", "检查更新", false],
    ["checking", "检查中", true],
    ["available", "开始下载", false],
    ["not-available", "检查更新", false],
    ["downloading", "下载中", true],
    ["downloaded", "重启安装", false],
    ["unsupported", "不可用", true],
    ["error", "检查更新", false],
  ] as const)("状态 %s 使用正确按钮", (status, label, disabled) => {
    const button = createButton();
    const text = createStatus();
    renderState(stateWith(status), button, text);
    expect(button.textContent).toBe(label);
    expect(button.disabled).toBe(disabled);
    expect(text.textContent).toBeTruthy();
  });

  it("发现更新和下载完成后使用主按钮样式", () => {
    for (const status of ["available", "downloaded"] as const) {
      const button = createButton();
      renderState(stateWith(status), button, createStatus());
      expect(button.classList.contains("btn-primary")).toBe(true);
      expect(button.classList.contains("btn-ghost")).toBe(false);
    }
  });

  it("显示新版本号、下载进度和开发环境提示", () => {
    const cases: Array<[UpdateStatus, string]> = [
      ["available", "发现新版本 2.4.0"],
      ["downloading", "正在下载更新：43%"],
      ["downloaded", "新版本 2.4.0 已下载"],
      ["unsupported", "开发环境不检查更新"],
    ];
    for (const [status, expected] of cases) {
      const text = createStatus();
      renderState(stateWith(status), createButton(), text);
      expect(text.textContent).toContain(expected);
    }
  });
});
