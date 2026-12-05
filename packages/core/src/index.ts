/**
 * @easylibary/core
 * 平台无关业务核心：领域规则、远程客户端、应用服务与 DI 组装入口。
 */

// 领域规则
export { analyze, type AnalyzeWindow } from "./domain/analyze";
export {
  parseReservations,
  reservationList,
} from "./domain/parseResv";
export {
  validateWindow,
  type InvalidWindowReason,
  type WindowValidation,
} from "./domain/validateWindow";
export {
  freeSegments,
  type OpenWindow,
  type Segment,
} from "./domain/freeSegments";
export {
  summarizeRoomSeats,
  type RoomSeatStats,
} from "./domain/roomStats";

// 远程客户端
export {
  RemoteApiClient,
  type RemoteApiClientOptions,
} from "./remote/RemoteApiClient";
export {
  RateLimiter,
  isRetryableError,
  sleep,
} from "./remote/rateLimiter";

// 应用服务
export {
  SeatService,
  type OneClickCriteria,
  type OneClickResult,
  type SeatServiceOptions,
} from "./services/SeatService";
export { ReservationService } from "./services/ReservationService";
export { TagService, type BulkTagResult } from "./services/TagService";
export { FavoriteService } from "./services/FavoriteService";
export { SettingService } from "./services/SettingService";
export { ScheduledService } from "./services/ScheduledService";
export { defaultClock, type Clock } from "./services/clock";

// 组装入口与门面
export {
  AppContainer,
  type AppContainerOptions,
  type AppFacade,
  type AuthStatus,
} from "./AppContainer";
