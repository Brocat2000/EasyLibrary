import { summarizeRoomSeats } from "../../src/domain/roomStats";
import type { ReservationRecord, Seat } from "@easylibary/shared";

const NOW = new Date(2026, 11, 2, 10, 0, 0);
const WINDOW = {
  begin: new Date(2026, 11, 2, 9, 0, 0),
  end: new Date(2026, 11, 2, 12, 0, 0),
};

function makeSeat(id: string, overrides: Partial<Seat> = {}): Seat {
  return {
    devId: id,
    devName: id,
    roomId: "R1",
    openState: 1,
    devProp: 2,
    ...overrides,
  };
}

function record(begin: string, end: string): ReservationRecord {
  return { startTime: begin, endTime: end, resvStatus: 0 };
}

describe("summarizeRoomSeats", () => {
  it("只统计当前窗口可约且带插座的座位", () => {
    const seats = [
      makeSeat("S1"),
      makeSeat("S2"),
      makeSeat("S3", {
        resvInfo: [record("2026-12-02 09:30:00", "2026-12-02 10:30:00")],
      }),
      makeSeat("S4", { openState: 0 }),
    ];
    const tags = { S1: 1, S2: 0, S3: 1, S4: 1 };

    expect(summarizeRoomSeats(seats, tags, WINDOW.begin, WINDOW.end, NOW)).toEqual({
      total: 4,
      freeCount: 2,
      freePlugCount: 1,
    });
  });

  it("可约座位均无插座时 freePlugCount 为 0", () => {
    const seats = [makeSeat("S1"), makeSeat("S2")];
    const tags = { S1: 0, S2: 0 };

    expect(summarizeRoomSeats(seats, tags, WINDOW.begin, WINDOW.end, NOW)).toEqual({
      total: 2,
      freeCount: 2,
      freePlugCount: 0,
    });
  });

  it("预约不落在目标窗口时，带插座座位仍可计入", () => {
    const seats = [
      makeSeat("S1", {
        resvInfo: [record("2026-12-02 13:00:00", "2026-12-02 14:00:00")],
      }),
    ];
    const tags = { S1: 1 };

    expect(summarizeRoomSeats(seats, tags, WINDOW.begin, WINDOW.end, NOW)).toEqual({
      total: 1,
      freeCount: 1,
      freePlugCount: 1,
    });
  });

  it("时段变化后重新计算可约带插座数量，不复用旧结果", () => {
    const seats = [
      makeSeat("S1", {
        resvInfo: [record("2026-12-02 09:30:00", "2026-12-02 10:30:00")],
      }),
    ];
    const tags = { S1: 1 };
    const earlyWindow = {
      begin: new Date(2026, 11, 2, 8, 0, 0),
      end: new Date(2026, 11, 2, 9, 0, 0),
    };
    const laterWindow = {
      begin: new Date(2026, 11, 2, 10, 0, 0),
      end: new Date(2026, 11, 2, 11, 0, 0),
    };

    expect(summarizeRoomSeats(seats, tags, earlyWindow.begin, earlyWindow.end, NOW)).toEqual({
      total: 1,
      freeCount: 1,
      freePlugCount: 1,
    });
    expect(summarizeRoomSeats(seats, tags, laterWindow.begin, laterWindow.end, NOW)).toEqual({
      total: 1,
      freeCount: 0,
      freePlugCount: 0,
    });
  });
});
