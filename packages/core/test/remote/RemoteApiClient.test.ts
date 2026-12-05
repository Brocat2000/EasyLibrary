import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RemoteApiClient } from "../../src/remote/RemoteApiClient";
import { MockAuthAdapter } from "../adapters/MockAuthAdapter";

describe("RemoteApiClient.fetchRooms 字段映射", () => {
  const originalFetch = global.fetch;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    global.fetch = fetchMock as unknown as typeof global.fetch;
  });
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("把接口 roomName/数字 roomId 映射为领域 Room 的 name/string roomId", async () => {
    const raw = {
      code: 0,
      message: "",
      data: [
        { roomId: 100540999, roomName: "图西楼一楼南区" },
        { roomId: 100543976, devName: "图西楼二楼北区" },
      ],
    };
    fetchMock.mockResolvedValue({
      text: async () => JSON.stringify(raw),
    });

    const client = new RemoteApiClient({ auth: new MockAuthAdapter() });
    const res = await client.fetchRooms();

    expect(res.code).toBe(0);
    expect(res.data).toHaveLength(2);
    expect(res.data[0].roomId).toBe("100540999");
    expect(res.data[0].name).toBe("图西楼一楼南区");
    expect(res.data[1].roomId).toBe("100543976");
    expect(res.data[1].name).toBe("图西楼二楼北区");
  });

  it("所有兜底源都失败时返回网络错误", async () => {
    const raw = { code: 300, message: "未登录", data: [] };
    fetchMock.mockResolvedValue({
      text: async () => JSON.stringify(raw),
    });

    const client = new RemoteApiClient({ auth: new MockAuthAdapter() });
    const res = await client.fetchRooms();

    expect(res.code).not.toBe(0);
  });
});

describe("RemoteApiClient.fetchMyReservations 状态判定", () => {
  const originalFetch = global.fetch;
  const NOW = 1_800_000_000_000;
  let fetchMock: ReturnType<typeof vi.fn>;
  let nowSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    global.fetch = fetchMock as unknown as typeof global.fetch;
    nowSpy = vi.spyOn(Date, "now").mockReturnValue(NOW);
  });
  afterEach(() => {
    global.fetch = originalFetch;
    nowSpy.mockRestore();
  });

  /** 构造一条 resvInfo 原始记录 */
  function record(over: Record<string, unknown>): Record<string, unknown> {
    return {
      uuid: over.uuid ?? "u-" + Math.random().toString(36).slice(2),
      resvBeginTime: NOW - 3_600_000,
      resvEndTime: NOW + 7_200_000,
      resvDelTime: null,
      endEarly: false,
      resvStatus: 1027,
      resvEndRealTime: null,
      resvDevInfoList: [{ devName: "F3A091" }],
      ...over,
    };
  }

  async function statesOf(records: Array<Record<string, unknown>>) {
    fetchMock.mockResolvedValue({
      text: async () => JSON.stringify({ code: 0, message: "", data: records }),
    });
    const client = new RemoteApiClient({ auth: new MockAuthAdapter() });
    const res = await client.fetchMyReservations();
    return res.data.map((r) => r.state);
  }

  it("手动结束：endEarly=false 但 resvEndRealTime 有值时判为 ended", async () => {
    const states = await statesOf([
      record({ resvStatus: 1153, resvEndRealTime: NOW - 1_800_000 }),
    ]);
    expect(states).toEqual(["ended"]);
  });

  it("正常结束：resvStatus=1217 且实际结束时间有值时判为 ended", async () => {
    const states = await statesOf([
      record({ resvStatus: 1217, resvEndRealTime: NOW - 600_000 }),
    ]);
    expect(states).toEqual(["ended"]);
  });

  it("resvStatus bit7 置位即使 resvEndRealTime 为 null 也判为 ended", async () => {
    const states = await statesOf([record({ resvStatus: 0x481 })]);
    expect(states).toEqual(["ended"]);
  });

  it("resvDelTime 有值时判为 cancelled", async () => {
    const states = await statesOf([record({ resvDelTime: NOW - 1000 })]);
    expect(states).toEqual(["cancelled"]);
  });

  it("兼容旧字段 endEarly=true 时判为 ended", async () => {
    const states = await statesOf([record({ endEarly: true })]);
    expect(states).toEqual(["ended"]);
  });

  it("未开始：实际结束时间为空、状态无 bit7、当前早于开始时间时判为 pending", async () => {
    const states = await statesOf([
      record({ resvBeginTime: NOW + 3_600_000, resvEndTime: NOW + 7_200_000 }),
    ]);
    expect(states).toEqual(["pending"]);
  });
});

