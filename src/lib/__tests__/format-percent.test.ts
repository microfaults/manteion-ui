import { formatLatencyMs, formatPercent } from "@/lib/utils";
import { describe, expect, it } from "vitest";

describe("formatPercent", () => {
  it("uses two decimals below 1%, one below 10%, none above", () => {
    expect(formatPercent(0)).toBe("0.00%");
    expect(formatPercent(0.31)).toBe("0.31%");
    expect(formatPercent(1.43)).toBe("1.4%");
    expect(formatPercent(4.2)).toBe("4.2%");
    expect(formatPercent(91.4)).toBe("91%");
  });
});

describe("formatLatencyMs", () => {
  it("keeps one decimal and switches to seconds at 1000 ms", () => {
    expect(formatLatencyMs(148.26)).toEqual({ value: "148.3", unit: "ms" });
    expect(formatLatencyMs(10.5)).toEqual({ value: "10.5", unit: "ms" });
    expect(formatLatencyMs(1234)).toEqual({ value: "1.2", unit: "s" });
  });
});
