import type {
  MyReservation,
  RemoteApiPort,
  ReservePayload,
  Result,
} from "@easylibary/shared";

/** 预约应用服务：下单、取消、我的预约（委托远程端口） */
export class ReservationService {
  constructor(private readonly remote: RemoteApiPort) {}

  reserve(payload: ReservePayload): Promise<Result<{ resvId?: string }>> {
    return this.remote.reserve(payload);
  }

  cancel(uuid: string): Promise<Result<unknown>> {
    return this.remote.cancel(uuid);
  }

  mine(): Promise<Result<MyReservation[]>> {
    return this.remote.fetchMyReservations();
  }
}
