import { SeatService } from "../../src/services/SeatService";
import type { Room, Seat } from "@easylibary/shared";
import { InMemoryStorageAdapter } from "../adapters/InMemoryStorageAdapter";
import { MockRemoteApi } from "../adapters/MockRemoteApi";

const NOW = new Date(2026, 10, 27, 10, 0, 0);
const CRITERIA = {
  begin: new Date(2026, 10, 27, 9, 0, 0),
  end: new Date(2026, 10, 27, 12, 0, 0),
};

const ROOMS: Room[] = [{ roomId: "R1", name: "图西楼三楼南区" }];

function freeSeat(devId: string): Seat {
  return {
    devId,
    devName: `NAME-${devId}`,
    roomId: "R1",
    openState: 1,
    devProp: 2,
  };
}

function reservedSeat(devId: string): Seat {
  return {
    ...freeSeat(devId),
    resvInfo: [
      {
        startTime: "2026-11-27 09:30:00",
        endTime: "2026-11-27 10:30:00",
        resvStatus: 0,
      },
    ],
  };
}

interface Harness {
  service: SeatService;
  remote: MockRemoteApi;
  storage: InMemoryStorageAdapter;
}

function harness(seats: Seat[]): Harness {
  const remote = new MockRemoteApi();
  remote.roomsResult = { code: 0, message: "", data: ROOMS };
  remote.seatsResult = { code: 0, message: "", data: seats };
  const storage = new InMemoryStorageAdapter();
  const service = new SeatService({
    remote,
    storage,
    clock: () => NOW,
  });
  return { service, remote, storage };
}

async function addFav(storage: InMemoryStorageAdapter, devId: string, sortNo: number): Promise<void> {
  await storage.addFavorite({
    devId,
    devName: `NAME-${devId}`,
    roomId: "R1",
    sortNo,
  });
}

describe("SeatService.oneClickPick", () => {
  it("第一个偏好座位可用时下单成功，且只调用一次下单", async () => {
    const { service, remote, storage } = harness([freeSeat("S1"), freeSeat("S2")]);
    await addFav(storage, "S1", 1);
    await addFav(storage, "S2", 2);

    const result = await service.oneClickPick(CRITERIA);
    expect(result.success).toBe(true);
    expect(result.seatName).toBe("NAME-S1");
    expect(remote.reserveCalls).toHaveLength(1);
    expect(remote.reserveCalls[0].devId).toBe("S1");
  });

  it("第一个被预约时自动顺延到第二个可用座位", async () => {
    const { service, remote, storage } = harness([
      reservedSeat("S1"),
      freeSeat("S2"),
    ]);
    await addFav(storage, "S1", 1);
    await addFav(storage, "S2", 2);

    const result = await service.oneClickPick(CRITERIA);
    expect(result.success).toBe(true);
    expect(result.seatName).toBe("NAME-S2");
    expect(remote.reserveCalls[0].devId).toBe("S2");
  });

  it("偏好座位均不可约时返回失败", async () => {
    const { service, storage } = harness([reservedSeat("S1")]);
    await addFav(storage, "S1", 1);

    const result = await service.oneClickPick(CRITERIA);
    expect(result.success).toBe(false);
    expect(result.message).toContain("均不可约");
  });

  it("收藏为空时返回失败", async () => {
    const { service } = harness([freeSeat("S1")]);
    const result = await service.oneClickPick(CRITERIA);
    expect(result.success).toBe(false);
    expect(result.message).toContain("列表为空");
  });

  it("时段非法时直接失败、不发起远程请求", async () => {
    const { service, remote } = harness([freeSeat("S1")]);
    const bad = { begin: CRITERIA.end, end: CRITERIA.begin };
    const result = await service.oneClickPick(bad);
    expect(result.success).toBe(false);
    expect(remote.seatCalls).toHaveLength(0);
  });

  it("下单失败时顺延，全部失败则返回失败", async () => {
    const { service, remote, storage } = harness([freeSeat("S1"), freeSeat("S2")]);
    remote.reserveResult = { code: 500, message: "座位已被抢", data: {} };
    await addFav(storage, "S1", 1);
    await addFav(storage, "S2", 2);

    const result = await service.oneClickPick(CRITERIA);
    expect(result.success).toBe(false);
    expect(remote.reserveCalls).toHaveLength(2);
    expect(result.message).toContain("下单均失败");
  });
});
