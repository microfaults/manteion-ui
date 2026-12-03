import { formatDurationMs, formatInteger, formatRate } from "@/lib/utils";
import { describe, expect, it } from "vitest";

describe("formatDurationMs", () => {
  it("spells durations with spaced units", () => {
    expect(formatDurationMs(8_000)).toBe("8 s");
    expect(formatDurationMs(18_400)).toBe("18 s");
    expect(formatDurationMs(130_000)).toBe("2 min 10 s");
    expect(formatDurationMs(240_000)).toBe("4 min");
    expect(formatDurationMs(4_320_000)).toBe("1 h 12 min");
    expect(formatDurationMs(3_600_000)).toBe("1 h");
    expect(formatDurationMs(null)).toBe("—");
    expect(formatDurationMs(Number.NaN)).toBe("—");
  });
});

describe("formatInteger", () => {
  it("uses comma separators", () => {
    expect(formatInteger(2495)).toBe("2,495");
    expect(formatInteger(0)).toBe("0");
    expect(formatInteger(undefined)).toBe("—");
  });
});

describe("formatRate", () => {
  it("prints whole req/s, never rps", () => {
    expect(formatRate(6.8)).toBe("7 req/s");
    expect(formatRate(817 / 120)).toBe("7 req/s");
    expect(formatRate(1234.4)).toBe("1,234 req/s");
    expect(formatRate(undefined)).toBe("—");
    expect(formatRate(Number.POSITIVE_INFINITY)).toBe("—");
  });
});
