import {
  SERIES_DASH,
  fitLabel,
  formatTick,
  formatValue,
  niceTicks,
  withUnit,
} from "@/components/charts/scale";
import { describe, expect, it } from "vitest";

describe("chart scale", () => {
  it("rounds ticks up from zero", () => {
    expect(niceTicks(364.9)).toEqual({ ticks: [0, 100, 200, 300, 400], top: 400 });
    expect(niceTicks(7.158)).toEqual({ ticks: [0, 2, 4, 6, 8], top: 8 });
    expect(niceTicks(1).ticks).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it("prints ticks at their exact value", () => {
    expect(formatTick(0.25)).toBe("0.25");
    expect(formatTick(2500)).toBe("2,500");
  });

  it("keeps a value's recorded precision", () => {
    expect(formatValue(364.9)).toBe("364.9");
    expect(formatValue(7)).toBe("7");
    expect(formatValue(6.808)).toBe("6.8");
    expect(formatValue(2500)).toBe("2,500");
  });

  it("joins units", () => {
    expect(withUnit("10.5", "ms")).toBe("10.5 ms");
    expect(withUnit("0.00", "%")).toBe("0.00%");
    expect(withUnit("3")).toBe("3");
  });

  it("fits labels to a width", () => {
    expect(fitLabel("catalog-latency-50ms", 60)).toBe("catalog-…");
    expect(fitLabel("plain", 60)).toBe("plain");
  });

  it("dashes every series from the third", () => {
    expect(SERIES_DASH).toEqual({
      1: undefined,
      2: undefined,
      3: "6 3",
      4: "2 3",
      5: "8 3 2 3",
      6: "12 4",
    });
  });
});
