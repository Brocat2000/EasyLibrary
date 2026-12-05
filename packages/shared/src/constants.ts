/**
 * 全局常量：站点、开放时间、预约规则、限流默认值。
 * 与现有 server.py / app.js 口径保持一致。
 */

export const SITE = "https://libzw.ustb.edu.cn";
export const API_PREFIX = "/ic-web";

/** 图书馆开放时间 */
export const OPEN_BEGIN = "07:00";
export const OPEN_END = "22:15";
export const OPEN_BEGIN_MINUTES = 7 * 60;
export const OPEN_END_MINUTES = 22 * 60 + 15;

/** 闭馆提示时段：[OPEN_END, 次日 06:00) */
export const CLOSED_NOTICE_END_MINUTES = 6 * 60;

/** 预约时长规则（分钟） */
export const MIN_MINUTES = 30;
export const MAX_MINUTES = 930;
export const TIME_STEP_MINUTES = 5;

/** 业务系统固定参数 */
export const SYS_KIND = 8;

/** 座位拉取限流默认值（对齐 server.py） */
export const DEFAULT_MAX_WORKERS = 2;
export const DEFAULT_GAP_SECONDS = 0.6;
/** 限流/网络错误退避（秒） */
export const RETRY_DELAYS = [2, 4, 8] as const;

/** 外部端点路径（相对 API_PREFIX） */
export const ENDPOINTS = {
  userInfo: "/auth/userInfo",
  roomAll: "/room/getAll",
  reserve: "/reserve",
  resvInfo: "/reserve/resvInfo",
  reserveDelete: "/reserve/delete",
} as const;

/** 区域列表的多源兜底路径（getAll 失败时依次尝试） */
export const ROOM_FALLBACK_SOURCES = [
  "/room/getAll",
  "/ic/quickSeat",
  "/home/page/room/idle",
  "/ic/userinfo",
  "/seatLab",
] as const;

/** 统一业务返回码 */
export const CODE_OK = 0;
export const CODE_AUTH_EXPIRED = 300;
export const CODE_NETWORK_ERROR = -1;
