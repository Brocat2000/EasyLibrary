import { analyze } from "../../src/domain/analyze";
import type { ReservationRecord, Seat } from "@easylibary/shared";

const NOW = new Date(2026, 10, 27, 10, 0, 0); // 2026-11-27 10:00
const WINDOW = {
  begin: new Date(2026, 10, 27, 9, 0, 0),
  end: new Date(2026, 10, 27, 12, 0, 0),
};

function makeSeat(overrides: Partial<Seat> = {}): Seat {
  return {
    devId: "S1",
    devName: "F3A001",
    roomId: "R1",
    openState: 1,
    devProp: 2,
    ...overrides,
  };
}

function record(
  begin: string,
  end: string,
  resvStatus = 0,
): ReservationRecord {
  return {
    startTime: begin,
    endTime: end,
    resvStatus,
  };
}

describe("analyze", () => {
  it("无预约时为 free", () => {
    const result = analyze(makeSeat(), WINDOW, NOW);
    expect(result.state).toBe("free");
    expect(result.nowUsing).toBe(false);
  });

  it("openState=0 时为 off", () => {
    const result = analyze(makeSeat({ openState: 0 }), WINDOW, NOW);
    expect(result.state).toBe("off");
  });

  it("devProp 不含可预约位时为 off", () => {
    const result = analyze(makeSeat({ devProp: 0 }), WINDOW, NOW);
    expect(result.state).toBe("off");
  });

  it("onlyView 时为 off", () => {
    const result = analyze(makeSeat({ onlyView: true }), WINDOW, NOW);
    expect(result.state).toBe("off");
  });

  it("窗口内有未签到预约时为 reserved", () => {
    const seat = makeSeat({
      resvInfo: [record("2026-11-27 09:30:00", "2026-11-27 10:30:00", 0)],
    });
    const result = analyze(seat, WINDOW, NOW);
    expect(result.state).toBe("reserved");
    expect(result.hit).not.toBeNull();
  });

  it("窗口内已签到且此刻在时段内为 busy", () => {
    const seat = makeSeat({
      resvInfo: [record("2026-11-27 09:30:00", "2026-11-27 10:30:00", 4)],
    });
    const result = analyze(seat, WINDOW, NOW);
    expect(result.state).toBe("busy");
    expect(result.nowUsing).toBe(true);
  });

  it("预约不落在目标窗口时窗口仍为 free", () => {
    const seat = makeSeat({
      resvInfo: [record("2026-11-27 13:00:00", "2026-11-27 14:00:00", 4)],
    });
    const result = analyze(seat, WINDOW, NOW);
    expect(result.state).toBe("free");
  });
});
