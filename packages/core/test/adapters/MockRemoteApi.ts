import type {
  MyReservation,
  RemoteApiPort,
  ReservePayload,
  Result,
  Room,
  Seat,
} from "@easylibary/shared";

/** 内存版 RemoteApiPort，返回值可配置，调用过程被记录以便断言 */
export class MockRemoteApi implements RemoteApiPort {
  roomsResult: Result<Room[]> = { code: 0, message: "", data: [] };
  seatsResult: Result<Seat[]> = { code: 0, message: "", data: [] };
  reserveResult: Result<{ resvId?: string }> = {
    code: 0,
    message: "",
    data: { resvId: "R1" },
  };
  myResult: Result<MyReservation[]> = { code: 0, message: "", data: [] };

  readonly reserveCalls: ReservePayload[] = [];
  readonly cancelCalls: string[] = [];
  readonly seatCalls: Array<{ roomIds: string; date: string }> = [];

  async fetchRooms(): Promise<Result<Room[]>> {
    return this.roomsResult;
  }

  async fetchSeats(params: {
    roomIds: string;
    date: string;
  }): Promise<Result<Seat[]>> {
    this.seatCalls.push(params);
    return this.seatsResult;
  }

  async reserve(
    payload: ReservePayload,
  ): Promise<Result<{ resvId?: string }>> {
    this.reserveCalls.push(payload);
    return this.reserveResult;
  }

  async cancel(uuid: string): Promise<Result<unknown>> {
    this.cancelCalls.push(uuid);
    return { code: 0, message: "", data: null };
  }

  async fetchMyReservations(): Promise<Result<MyReservation[]>> {
    return this.myResult;
  }

  async fetchUserInfo(): Promise<Result<MyReservation>> {
    return { code: 0, message: "", data: null as unknown as MyReservation };
  }
}
