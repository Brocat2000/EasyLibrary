import { validateWindow } from "../../src/domain/validateWindow";

function at(hour: number, minute = 0): Date {
  return new Date(2026, 10, 27, hour, minute, 0);
}

describe("validateWindow", () => {
  it("合法窗口通过，开放边界 07:00 与 22:15 均包含", () => {
    expect(validateWindow(at(7), at(7, 30))).toEqual({ valid: true });
    expect(validateWindow(at(9), at(12))).toEqual({ valid: true });
    expect(validateWindow(at(21, 45), at(22, 15))).toEqual({ valid: true });
    expect(validateWindow(at(7), at(22, 15))).toEqual({ valid: true });
  });

  it("早于 07:00 或晚于 22:15 为 outside_open", () => {
    expect(validateWindow(at(6, 55), at(7, 30))).toEqual({
      valid: false,
      reason: "outside_open",
    });
    expect(validateWindow(at(21, 45), at(22, 20))).toEqual({
      valid: false,
      reason: "outside_open",
    });
  });

  it("无效日期为 invalid", () => {
    expect(validateWindow(new Date("invalid"), at(9))).toEqual({
      valid: false,
      reason: "invalid",
    });
  });

  it("跨天为 cross_day", () => {
    const nextDay = new Date(2026, 10, 28, 7, 30, 0);
    expect(validateWindow(at(22), nextDay)).toEqual({
      valid: false,
      reason: "cross_day",
    });
  });

  it("短于 30 分钟为 too_short", () => {
    const result = validateWindow(at(9), at(9, 20));
    expect(result).toEqual({ valid: false, reason: "too_short" });
  });

  it("非 5 分钟粒度为 bad_step", () => {
    const result = validateWindow(at(9, 5), at(10, 7));
    expect(result).toEqual({ valid: false, reason: "bad_step" });
  });

  it("开始不早于结束为 bad_order", () => {
    const result = validateWindow(at(12), at(9));
    expect(result).toEqual({ valid: false, reason: "bad_order" });
  });
});
