import { API_PREFIX } from "@easylibary/shared";

/** 查询参数值（undefined/null/空串会被过滤） */
export type QueryParams = Record<
  string,
  string | number | undefined | null
>;

/** 拼接外部 URL，并附加清理后的查询参数。base 为空时输出相对路径（供开发代理） */
export function buildUrl(
  base: string,
  path: string,
  params?: QueryParams,
): string {
  let url = `${base}${API_PREFIX}${path}`;
  if (!params) return url;

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.append(key, String(value));
    }
  }
  const query = search.toString();
  if (query) url += url.includes("?") ? `&${query}` : `?${query}`;
  return url;
}
