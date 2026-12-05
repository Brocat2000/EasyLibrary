import {
  createNullLogger,
  formatFull,
  ymd,
  type LoggerPort,
  type RemoteApiPort,
  type Result,
  type Room,
  type Seat,
  type StoragePort,
} from "@easylibary/shared";
import { analyze } from "../domain/analyze";
import {
  validateWindow,
  type InvalidWindowReason,
} from "../domain/validateWindow";
import type { Clock } from "./clock";

/** 一键选座输入 */
export interface OneClickCriteria {
  begin: Date;
  end: Date;
}

/** 一键选座结果 */
export interface OneClickResult {
  success: boolean;
  seatName?: string;
  message: string;
}

const REASON_TEXT: Record<InvalidWindowReason, string> = {
  invalid: "请选择有效的预约时间",
  bad_order: "开始时间必须早于结束时间",
  cross_day: "预约时段不能跨天",
  outside_open: "预约时间须在 07:00–22:15 之间",
  too_short: "最短预约 30 分钟",
  too_long: "单次最长 930 分钟（约 15.5 小时）",
  bad_step: "时间需为 5 分钟整数倍",
};

export interface SeatServiceOptions {
  remote: RemoteApiPort;
  storage: StoragePort;
  clock: Clock;
  logger?: LoggerPort;
}

/** 座位与一键选座应用服务 */
export class SeatService {
  private readonly remote: RemoteApiPort;
  private readonly storage: StoragePort;
  private readonly clock: Clock;
  private readonly logger: LoggerPort;

  constructor(options: SeatServiceOptions) {
    this.remote = options.remote;
    this.storage = options.storage;
    this.clock = options.clock;
    this.logger = options.logger ?? createNullLogger();
  }

  loadRooms(): Promise<Result<Room[]>> {
    return this.remote.fetchRooms();
  }

  loadSeats(params: {
    roomIds: string;
    date: string;
  }): Promise<Result<Seat[]>> {
    return this.remote.fetchSeats(params);
  }

  /**
   * 一键选座：校验时段 → 拉房间/座位 → 按收藏顺序找第一个 free 座位
   * 下单，成功即停；下单失败自动顺延。对齐 backend_one_click_pick。
   */
  async oneClickPick(criteria: OneClickCriteria): Promise<OneClickResult> {
    this.logger.info("一键选座开始", {
      begin: formatFull(criteria.begin), end: formatFull(criteria.end),
    });
    const validation = validateWindow(criteria.begin, criteria.end);
    if (!validation.valid) {
      const message = REASON_TEXT[validation.reason ?? "bad_order"];
      this.logger.warn("一键选座时段校验失败", { reason: validation.reason });
      return { success: false, message };
    }

    const rooms = await this.remote.fetchRooms();
    if (rooms.code !== 0) {
      this.logger.warn("一键选座拉取房间失败", { message: rooms.message });
      return { success: false, message: rooms.message };
    }
    const roomIds = rooms.data.map((r) => r.roomId).join(",");
    const date = ymd(criteria.begin);

    const seatsResult = await this.remote.fetchSeats({ roomIds, date });
    if (seatsResult.code === 300) {
      this.logger.warn("一键选座登录过期");
      return { success: false, message: "登录已过期，请重新登录" };
    }
    if (seatsResult.code !== 0) {
      this.logger.warn("一键选座拉取座位失败", { message: seatsResult.message });
      return { success: false, message: seatsResult.message };
    }

    const byId = new Map(
      seatsResult.data.map((seat) => [String(seat.devId), seat]),
    );
    const favorites = await this.storage.getFavorites();
    if (!favorites.length) {
      this.logger.warn("一键选座偏好列表为空");
      return {
        success: false,
        message: "收藏（偏好）列表为空，无法一键选座",
      };
    }

    let candidates = 0;
    for (const favorite of favorites) {
      const seat = byId.get(String(favorite.devId));
      if (!seat) continue;

      const analysis = analyze(
        seat,
        { begin: criteria.begin, end: criteria.end },
        this.clock(),
      );
      if (analysis.state !== "free") continue;
      candidates++;
      this.logger.info("一键选座尝试下单", { seat: seat.devName });

      const reserveResult = await this.remote.reserve({
        devId: seat.devId,
        begin: formatFull(criteria.begin),
        end: formatFull(criteria.end),
      });
      if (reserveResult.code === 0) {
        const seatName = seat.devName || favorite.devName;
        this.logger.info("一键选座成功", { seat: seatName });
        return {
          success: true,
          seatName,
          message: `预约成功：${seatName}`,
        };
      }
      this.logger.warn("一键选座下单失败，顺延", {
        seat: seat.devName, message: reserveResult.message,
      });
    }

    if (candidates === 0) {
      this.logger.warn("一键选座无可用偏好座位");
      return { success: false, message: "偏好座位在所选时段均不可约" };
    }
    this.logger.warn("一键选座所有可约座位下单失败");
    return {
      success: false,
      message: "可约座位下单均失败（可能被抢），请稍后重试",
    };
  }
}
