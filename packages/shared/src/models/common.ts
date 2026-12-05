/**
 * 统一返回结构，对齐现有后端 { code, message, data }。
 * code=0 成功；300 登录失效；-1 网络错误；其余为业务错误码。
 */
export interface Result<T> {
  code: number;
  message: string;
  data: T;
}

export type Ok<T> = Result<T> & { code: 0 };

/** 构造成功结果 */
export function ok<T>(data: T, message = ""): Result<T> {
  return { code: 0, message, data };
}

/** 构造失败结果 */
export function fail<T = null>(code: number, message: string, data: T = null as T): Result<T> {
  return { code, message, data };
}
