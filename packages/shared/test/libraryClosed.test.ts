import { describe, expect, it } from "vitest";
import { isLibraryClosed } from "../src/utils/time";

function at(hour: number, minute: number): Date {
  return new Date(2026, 11, 2, hour, minute, 0);
}

describe("isLibraryClosed", () => {
  it.each([
    [22, 14, false],
    [22, 15, true],
    [23, 59, true],
    [0, 0, true],
    [5, 59, true],
    [6, 0, false],
    [7, 0, false],
  ])("%02i:%02i 的闭馆提示状态为 %s", (hour, minute, expected) => {
    expect(isLibraryClosed(at(hour, minute))).toBe(expected);
  });

  it("无效时间不触发提示", () => {
    expect(isLibraryClosed(new Date("invalid"))).toBe(false);
  });
});
