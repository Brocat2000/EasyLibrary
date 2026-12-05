import type { Result } from "../models/common";
import type { MyReservation } from "../models/reservation";
import type { Room } from "../models/room";
import type { Seat } from "../models/seat";

/** 下单载荷 */
export interface ReservePayload {
  devId: string;
  /** "YYYY-MM-DD HH:MM:SS" */
  begin: string;
  end: string;
}

/** 外部网站调用端口（统一鉴权、限流、重试、错误码转换） */
export interface RemoteApiPort {
  fetchUserInfo(): Promise<Result<MyReservation>>;
  fetchRooms(): Promise<Result<Room[]>>;
  fetchSeats(params: {
    roomIds: string;
    date: string;
  }): Promise<Result<Seat[]>>;
  reserve(payload: ReservePayload): Promise<Result<{ resvId?: string }>>;
  cancel(uuid: string): Promise<Result<unknown>>;
  fetchMyReservations(): Promise<Result<MyReservation[]>>;
}
