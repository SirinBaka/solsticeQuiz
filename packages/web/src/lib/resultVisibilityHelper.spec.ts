import { describe, expect, it } from "vitest";
import {
  DEFAULT_RESULT_DELAY_MINUTES,
  formatRemainingDelay,
  getResultDelayMinutes,
  getResultVisibilityState,
} from "./resultVisibilityHelper";

describe("resultVisibilityHelper", () => {
  it("defaults delay minutes to 15 when missing or invalid", () => {
    expect(getResultDelayMinutes(undefined)).toBe(DEFAULT_RESULT_DELAY_MINUTES);
    expect(getResultDelayMinutes({ resultDelayMinutes: 0 })).toBe(15);
    expect(getResultDelayMinutes({ resultDelayMinutes: -5 })).toBe(15);
    expect(getResultDelayMinutes({ resultDelayMinutes: 20 })).toBe(20);
  });

  it("shows results immediately when showResults is immediately or unset", () => {
    const submittedAt = "2026-12-01T10:00:00.000Z";
    const now = new Date("2026-12-01T10:00:05.000Z").getTime();

    const state = getResultVisibilityState({ showResults: "immediately" }, submittedAt, now);
    expect(state.canShowResults).toBe(true);
    expect(state.remainingMs).toBe(0);
  });

  it("never shows results when showResults is never", () => {
    const submittedAt = "2026-12-01T10:00:00.000Z";
    const now = new Date("2026-12-01T12:00:00.000Z").getTime();

    const state = getResultVisibilityState({ showResults: "never" }, submittedAt, now);
    expect(state.canShowResults).toBe(false);
    expect(state.mode).toBe("never");
  });

  it("hides results during the 15-minute delay and unlocks once 15 minutes pass", () => {
    const submittedAt = "2026-12-01T10:00:00.000Z";
    const after5Min = new Date("2026-12-01T10:05:00.000Z").getTime();
    const after15Min = new Date("2026-12-01T10:15:00.000Z").getTime();

    const lockedState = getResultVisibilityState({ showResults: "after_delay" }, submittedAt, after5Min);
    expect(lockedState.canShowResults).toBe(false);
    expect(lockedState.delayMinutes).toBe(15);
    expect(lockedState.remainingMs).toBe(10 * 60 * 1000);

    const unlockedState = getResultVisibilityState({ showResults: "after_delay" }, submittedAt, after15Min);
    expect(unlockedState.canShowResults).toBe(true);
    expect(unlockedState.remainingMs).toBe(0);
  });

  it("respects custom resultDelayMinutes", () => {
    const submittedAt = "2026-12-01T10:00:00.000Z";
    const after20Min = new Date("2026-12-01T10:20:00.000Z").getTime();
    const after30Min = new Date("2026-12-01T10:30:00.000Z").getTime();

    expect(
      getResultVisibilityState(
        { showResults: "after_delay", resultDelayMinutes: 30 },
        submittedAt,
        after20Min,
      ).canShowResults,
    ).toBe(false);

    expect(
      getResultVisibilityState(
        { showResults: "after_delay", resultDelayMinutes: 30 },
        submittedAt,
        after30Min,
      ).canShowResults,
    ).toBe(true);
  });

  it("formats remaining delay cleanly", () => {
    expect(formatRemainingDelay(15 * 60 * 1000)).toBe("15:00");
    expect(formatRemainingDelay((14 * 60 + 9) * 1000)).toBe("14:09");
    expect(formatRemainingDelay(0)).toBe("00:00");
  });
});
