import {
  CODE_NETWORK_ERROR,
  DEFAULT_GAP_SECONDS,
  DEFAULT_MAX_WORKERS,
  ENDPOINTS,
  ROOM_FALLBACK_SOURCES,
  RETRY_DELAYS,
  SITE,
  SYS_KIND,
  createNullLogger,
  hm,
  ymdDash,
  type AuthPort,
  type Credential,
  type LoggerPort,
  type MyReservation,
  type MyReservationState,
  type RemoteApiPort,
  type ReservePayload,
  type Result,
  type Room,
  type Seat,
} from "@easylibary/shared";
import { RateLimiter, isRetryableError, sleep } from "./rateLimiter";
import { buildUrl, type QueryParams } from "./endpoints";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

/** 构造网络错误结果（data 用 null 占位，类型上对齐目标 T） */
function networkError<T>(message: string): Result<T> {
  return { code: CODE_NETWORK_ERROR, message, data: null as unknown as T };
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/**
 * 把各兜底源返回的原始房间对象统一映射为领域 Room（对齐 server.py normalize_room）。
 * 接口实际字段为 roomName/数字 roomId，领域模型用 name/string roomId。
 */
function normalizeRoom(raw: Record<string, unknown>): Room {
  const roomId = String(raw.roomId ?? raw.devId ?? "");
  const name = String(
    raw.roomName ?? raw.devName ?? raw.kindName ?? raw.name ?? `区域${roomId}`,
  );
  return {
    roomId,
    name,
    totalCount: typeof raw.totalNum === "number" ? raw.totalNum : undefined,
    remainCount: typeof raw.idleNum === "number" ? raw.idleNum : undefined,
  };
}

/** 构造鉴权请求头，对齐 server.py build_headers */
function buildHeaders(credential: Credential | null): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": UA,
    Accept: "application/json, text/plain, */*",
    "Content-Type": "application/json; charset=UTF-8",
    "X-Requested-With": "XMLHttpRequest",
    Origin: SITE,
    Referer: `${SITE}/`,
    lan: "1",
  };
  if (credential?.token) headers.token = credential.token;
  if (credential?.cookie) headers.Cookie = credential.cookie;
  return headers;
}

/** resvStatus 位掩码：bit7 表示预约已结束（手动提前或正常结束） */
const RESV_STATUS_ENDED = 0x80;

/** /reserve/resvInfo 原始记录的最小结构 */
interface RawResvInfoRecord {
  uuid?: string;
  resvId?: string;
  resvBeginTime?: number;
  resvEndTime?: number;
  resvDelTime?: unknown;
  endEarly?: boolean;
  /** 系统权威状态码（位掩码），bit7(0x80)=已结束，bit1(0x02)=待签到/未开始 */
  resvStatus?: number;
  /** 实际结束时间；非空即表示该预约已结束（含手动提前结束与正常结束），未结束为 null */
  resvEndRealTime?: number | null;
  resvDevInfoList?: Array<{
    devName?: string;
    roomName?: string;
    devId?: string;
    roomId?: string;
  }>;
}

export interface RemoteApiClientOptions {
  auth: AuthPort;
  logger?: LoggerPort;
  maxWorkers?: number;
  gapSeconds?: number;
  /** API 基址；默认 SITE（绝对 URL），浏览器开发形态传空串走相对路径代理 */
  apiBase?: string;
}

/** 外部网站 API 客户端：fetch 实现 RemoteApiPort */
export class RemoteApiClient implements RemoteApiPort {
  private readonly limiter: RateLimiter;
  private readonly maxWorkers: number;
  private readonly apiBase: string;
  private readonly logger: LoggerPort;

  constructor(private readonly options: RemoteApiClientOptions) {
    this.limiter = new RateLimiter(options.gapSeconds ?? DEFAULT_GAP_SECONDS);
    this.maxWorkers = options.maxWorkers ?? DEFAULT_MAX_WORKERS;
    this.apiBase = options.apiBase ?? SITE;
    this.logger = options.logger ?? createNullLogger();
  }

  /** 最底层请求：注入鉴权头，网络异常与非 JSON 均归一为 Result */
  private async rawRequest<T>(
    method: string,
    path: string,
    params?: QueryParams,
    body?: unknown,
  ): Promise<Result<T>> {
    const credential = await this.options.auth.getCredential();
    const url = buildUrl(this.apiBase, path, params);
    this.logger.debug("API 请求", { method, url, hasBody: body !== undefined });

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers: buildHeaders(credential),
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      this.logger.error("API 网络异常", { method, url, error: errorText(e) });
      return networkError<T>(`网络请求失败: ${errorText(e)}`);
    }

    const text = await response.text();
    try {
      const parsed = JSON.parse(text) as Result<T>;
      if (parsed.code !== 0) {
        this.logger.warn("API 业务返回非0", { method, url, code: parsed.code, message: parsed.message });
      } else {
        this.logger.debug("API 响应成功", { method, url });
      }
      return parsed;
    } catch {
      this.logger.error("API 返回不是 JSON", { method, url });
      return networkError<T>("接口返回不是 JSON");
    }
  }

  /** 节流后的单次座位请求 */
  private async throttledSeatRequest(
    roomId: string,
    date: string,
  ): Promise<Result<Seat[]>> {
    await this.limiter.throttle();
    return this.rawRequest<Seat[]>("GET", ENDPOINTS.reserve, {
      roomIds: roomId,
      resvDates: date,
      sysKind: SYS_KIND,
    });
  }

  /** 单区域拉取，限流/网络错误按 2/4/8 秒退避重试 */
  private async fetchOneRoom(
    roomId: string,
    date: string,
  ): Promise<Result<Seat[]>> {
    let result = await this.throttledSeatRequest(roomId, date);
    for (const delay of RETRY_DELAYS) {
      if (result.code === 0 && Array.isArray(result.data)) return result;
      if (!isRetryableError(result)) break;
      this.logger.warn("座位请求可重试错误，退避重试", {
        roomId, code: result.code, waitSeconds: delay,
      });
      await sleep(delay * 1000);
      result = await this.throttledSeatRequest(roomId, date);
    }
    return result;
  }

  async fetchUserInfo(): Promise<Result<MyReservation>> {
    return this.rawRequest<MyReservation>("GET", ENDPOINTS.userInfo);
  }

  async fetchRooms(): Promise<Result<Room[]>> {
    for (const path of ROOM_FALLBACK_SOURCES) {
      const result = await this.rawRequest<Record<string, unknown>[]>(
        "GET",
        path,
        { sysKind: SYS_KIND },
      );
      if (result.code === 0 && Array.isArray(result.data) && result.data.length) {
        return {
          code: result.code,
          message: result.message,
          data: result.data.map(normalizeRoom),
        };
      }
    }
    return networkError<Room[]>("获取区域信息失败");
  }

  /** 多区域低并发拉取并合并（接口只支持单个 roomId） */
  async fetchSeats(params: {
    roomIds: string;
    date: string;
  }): Promise<Result<Seat[]>> {
    const ids = params.roomIds
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const seats: Seat[] = [];
    const errors: Array<{ roomId: string; code: number; message: string }> = [];

    let cursor = 0;
    const worker = async (): Promise<void> => {
      while (cursor < ids.length) {
        const roomId = ids[cursor++];
        const result = await this.fetchOneRoom(roomId, params.date);
        if (result.code === 0 && Array.isArray(result.data)) {
          seats.push(...result.data);
        } else {
          errors.push({
            roomId,
            code: result.code,
            message: result.message,
          });
        }
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(this.maxWorkers, ids.length) }, worker),
    );

    if (!seats.length && errors.length) {
      if (errors.every((e) => e.code === 300)) {
        return {
          code: 300,
          message: errors[0].message || "登录已过期",
          data: [],
        };
      }
      return {
        code: CODE_NETWORK_ERROR,
        message: errors[0].message || "获取座位失败",
        data: [],
      };
    }
    return { code: 0, message: "", data: seats };
  }

  async reserve(
    payload: ReservePayload,
  ): Promise<Result<{ resvId?: string }>> {
    const credential = await this.options.auth.getCredential();
    if (!credential?.token) {
      return { code: 300, message: "请先登录", data: {} };
    }
    const body = {
      sysKind: SYS_KIND,
      appAccNo: credential.accNo,
      memberKind: 1,
      resvMember: [credential.accNo],
      resvBeginTime: payload.begin,
      resvEndTime: payload.end,
      testName: "",
      captcha: "",
      resvProperty: 0,
      resvDev: [payload.devId],
      memo: "",
    };
    return this.rawRequest("POST", ENDPOINTS.reserve, undefined, body);
  }

  async cancel(uuid: string): Promise<Result<unknown>> {
    return this.rawRequest("POST", ENDPOINTS.reserveDelete, undefined, {
      uuid,
    });
  }

  async fetchMyReservations(): Promise<Result<MyReservation[]>> {
    const today = new Date();
    const result = await this.rawRequest<unknown[]>(
      "GET",
      ENDPOINTS.resvInfo,
      {
        beginDate: ymdDash(this.offsetDays(today, -1)),
        endDate: ymdDash(this.offsetDays(today, 7)),
        needStatus: 8582,
        page: 1,
        pageNum: 20,
      },
    );
    if (result.code !== 0) {
      return { code: result.code, message: result.message, data: [] };
    }

    const nowMs = Date.now();
    const data = (result.data ?? [])
      .map((raw) => this.normalizeReservation(raw, nowMs))
      .filter((v): v is MyReservation => v !== null)
      .sort((a, b) => a.beginMs - b.beginMs);
    return { code: 0, message: "", data };
  }

  private normalizeReservation(
    raw: unknown,
    nowMs: number,
  ): MyReservation | null {
    const record = raw as RawResvInfoRecord;
    if (!record.uuid) return null;

    const device = record.resvDevInfoList?.[0] ?? {};
    const beginMs = record.resvBeginTime ?? 0;
    const endMs = record.resvEndTime ?? 0;

    // 真实接口里手动结束的记录 endEarly 恒为 false，结束以 resvEndRealTime 非空
    // 或 resvStatus 的 bit7(0x80) 为准；endEarly/resvDelTime 仅作兼容兜底
    const statusCode = typeof record.resvStatus === "number" ? record.resvStatus : 0;
    const endedByRealTime = record.resvEndRealTime != null;
    const endedByStatus = (statusCode & RESV_STATUS_ENDED) === RESV_STATUS_ENDED;

    let state: MyReservationState;
    if (record.resvDelTime) state = "cancelled";
    else if (endedByRealTime || endedByStatus || record.endEarly) state = "ended";
    else if (nowMs < beginMs) state = "pending";
    else if (nowMs < endMs) state = "using";
    else state = "ended";

    return {
      uuid: record.uuid,
      resvId: record.resvId,
      devName: device.devName ?? "",
      roomName: device.roomName,
      devId: device.devId,
      roomId: device.roomId,
      begin: beginMs ? this.formatMs(beginMs) : "",
      end: endMs ? this.formatMs(endMs) : "",
      beginMs,
      endMs,
      state,
    };
  }

  private offsetDays(date: Date, days: number): Date {
    const copy = new Date(date.getTime());
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  private formatMs(ms: number): string {
    const date = new Date(ms);
    return `${ymdDash(date)} ${hm(date)}`;
  }
}
