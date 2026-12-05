import { describe, expect, it } from "vitest";
import { redact } from "../src/utils/redact";

describe("redact 脱敏", () => {
  it("命中敏感字段名替换为 [REDACTED]（不区分大小写）", () => {
    const input = {
      token: "abc123",
      Cookie: "JSESSIONID=xyz",
      Authorization: "Bearer x",
      password: "p",
      safe: "keep",
    };
    const out = redact(input) as Record<string, unknown>;
    expect(out.token).toBe("[REDACTED]");
    expect(out.Cookie).toBe("[REDACTED]");
    expect(out.Authorization).toBe("[REDACTED]");
    expect(out.password).toBe("[REDACTED]");
    expect(out.safe).toBe("keep");
  });

  it("包含匹配（如 myToken、sessionId）也脱敏", () => {
    const out = redact({ myToken: "t", sessionId: "s", credentialData: "c" }) as Record<string, unknown>;
    expect(out.myToken).toBe("[REDACTED]");
    expect(out.sessionId).toBe("[REDACTED]");
    expect(out.credentialData).toBe("[REDACTED]");
  });

  it("递归处理嵌套对象与数组", () => {
    const input = {
      outer: { token: "secret", name: "n" },
      list: [{ cookie: "c" }, { id: 1 }],
    };
    const out = redact(input) as any;
    expect(out.outer.token).toBe("[REDACTED]");
    expect(out.outer.name).toBe("n");
    expect(out.list[0].cookie).toBe("[REDACTED]");
    expect(out.list[1].id).toBe(1);
  });

  it("循环引用不报错，标记 [Circular]", () => {
    const input: any = { name: "loop" };
    input.self = input;
    const out = redact(input) as any;
    expect(out.name).toBe("loop");
    expect(out.self).toBe("[Circular]");
  });

  it("Error 仅保留 name/message，stack 脱敏", () => {
    const out = redact(new Error("boom")) as Record<string, unknown>;
    expect(out.name).toBe("Error");
    expect(out.message).toBe("boom");
    expect(out.stack).toBe("[REDACTED]");
  });

  it("原始值与 null 原样返回", () => {
    expect(redact(42)).toBe(42);
    expect(redact("str")).toBe("str");
    expect(redact(null)).toBe(null);
    expect(redact(undefined)).toBe(undefined);
  });
});
