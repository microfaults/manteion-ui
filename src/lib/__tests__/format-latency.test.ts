import { SAMPLE_RECORDED_RESULTS } from "@/lib/api/mock-fixtures";
import { formatLatencyUs } from "@/lib/utils";
import { describe, expect, it } from "vitest";

describe("formatLatencyUs", () => {
  it("puts a space before the unit and keeps one decimal in ms", () => {
    expect(formatLatencyUs(undefined)).toBe("—");
    expect(formatLatencyUs(null)).toBe("—");
    expect(formatLatencyUs(Number.NaN)).toBe("—");
    expect(formatLatencyUs(850)).toBe("850 µs");
    expect(formatLatencyUs(7_000)).toBe("7.0 ms");
    expect(formatLatencyUs(10_500)).toBe("10.5 ms");
    expect(formatLatencyUs(364_900)).toBe("364.9 ms");
    expect(formatLatencyUs(366_300)).toBe("366.3 ms");
  });

  it("switches to seconds at 1000 ms", () => {
    expect(formatLatencyUs(999_900)).toBe("999.9 ms");
    expect(formatLatencyUs(1_000_000)).toBe("1.0 s");
    expect(formatLatencyUs(1_250_000)).toBe("1.3 s");
  });

  it("shows every recorded sample figure as recorded, to one decimal place", () => {
    for (const r of Object.values(SAMPLE_RECORDED_RESULTS)) {
      for (const ms of [r.p50_ms, r.p95_ms, r.p99_ms]) {
        expect(formatLatencyUs(Math.round(ms * 1000))).toBe(`${ms.toFixed(1)} ms`);
      }
    }
  });
});
