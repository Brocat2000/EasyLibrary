import { describe, expect, it } from "vitest";
import { parseJobTime } from "../src/utils/time";

describe("parseJobTime 定时任务时刻解析", () => {
  it("解析 YYYYMMDD + HH:MM 紧凑格式（修复前的失败场景）", () => {
    const d = parseJobTime("20261128", "12:22");
    expect(d).not.toBeNull();
    expect(d!.getFullYear()).toBe(2026);
    expect(d!.getMonth()).toBe(10); // 11 月
    expect(d!.getDate()).toBe(28);
    expect(d!.getHours()).toBe(12);
    expect(d!.getMinutes()).toBe(22);
  });

  it("兼容 YYYY-MM-DD 格式", () => {
    const d = parseJobTime("2026-11-28", "07:05");
    expect(d).not.toBeNull();
    expect(d!.getMinutes()).toBe(5);
  });

  it("非法输入返回 null", () => {
    expect(parseJobTime("", "")).toBeNull();
    expect(parseJobTime("20261128", "not-a-time")).toBeNull();
  });
});
