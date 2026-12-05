/** 命中以下关键字（不区分大小写、包含匹配）的字段值一律脱敏 */
const SENSITIVE_KEY_PARTS = [
  "token",
  "cookie",
  "password",
  "passwd",
  "secret",
  "openid",
  "jwt",
  "credential",
  "authorization",
  "sessionid",
];

const REDACTED = "[REDACTED]";

function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase();
  return SENSITIVE_KEY_PARTS.some((part) => lower.includes(part));
}

/**
 * 深拷贝并脱敏：对象/数组递归处理，命中敏感字段名替换为 [REDACTED]。
 * 使用 WeakSet 防止循环引用；Error 仅保留 name/message，不输出完整堆栈中的敏感上下文。
 */
export function redact(value: unknown, seen: WeakSet<object> = new WeakSet()): unknown {
  if (value === null || typeof value !== "object") return value;

  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: REDACTED };
  }

  const obj = value as object;
  if (seen.has(obj)) return "[Circular]";
  seen.add(obj);

  if (Array.isArray(value)) return value.map((item) => redact(item, seen));

  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (isSensitiveKey(key)) out[key] = REDACTED;
    else out[key] = redact(val, seen);
  }
  return out;
}
