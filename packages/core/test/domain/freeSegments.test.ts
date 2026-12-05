import { freeSegments } from "../../src/domain/freeSegments";
import type { ReservationRecord, Seat } from "@easylibary/shared";

const OPEN = {
  begin: new Date(2026, 10, 27, 7, 0, 0),
  end: new Date(2026, 10, 27, 22, 15, 0),
};

function makeSeat(records: ReservationRecord[]): Seat {
  return {
    devId: "S1",
    devName: "F3A001",
    roomId: "R1",
    openState: 1,
    devProp: 2,
    resvInfo: records,
  };
}

function record(begin: string, end: string): ReservationRecord {
  return { startTime: begin, endTime: end, resvStatus: 0 };
}

describe("freeSegments", () => {
  it("无预约时返回整个开放区间", () => {
    const free = freeSegments(makeSeat([]), OPEN);
    expect(free).toHaveLength(1);
    expect(free[0].begin).toEqual(OPEN.begin);
    expect(free[0].end).toEqual(OPEN.end);
  });

  it("中间占用时返回前后两个空闲段", () => {
    const free = freeSegments(
      makeSeat([record("2026-11-27 10:00:00", "2026-11-27 12:00:00")]),
      OPEN,
    );
    expect(free).toHaveLength(2);
    expect(free[0].end.getHours()).toBe(10);
    expect(free[1].begin.getHours()).toBe(12);
  });

  it("占用超出开放边界时被裁剪", () => {
    const free = freeSegments(
      makeSeat([record("2026-11-27 06:00:00", "2026-11-27 08:00:00")]),
      OPEN,
    );
    expect(free).toHaveLength(1);
    expect(free[0].begin.getHours()).toBe(8);
  });
});
