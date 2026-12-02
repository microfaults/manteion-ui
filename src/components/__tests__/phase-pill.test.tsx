import { PhasePill } from "@/components/phase-pill";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

// Families and states differ in shape, not colour alone: baseline is an
// outline, isolation solid, combined striped, pending and skipped dashed.
function pill(name: string, status: Parameters<typeof PhasePill>[0]["status"]) {
  render(<PhasePill name={name} status={status} />);
  return screen.getByRole("img");
}

describe("PhasePill", () => {
  it("colors free-form isolation-* names with the isolation family", () => {
    expect(pill("isolation-productcatalog", "completed").className).toContain("bg-phase-isolation");
  });

  it("overrides the family color for paused so it reads as halted", () => {
    expect(pill("isolation-productcatalog", "paused").className).toContain("bg-status-degraded");
  });

  it("renders skipped dashed like a not-run phase", () => {
    const cls = pill("combined", "skipped").className;
    expect(cls).toContain("border-dashed");
    expect(cls).toContain("border-phase-pending");
    expect(cls).not.toContain("bg-phase-pending");
  });

  it("renders pending dashed", () => {
    const cls = pill("isolation-x", "pending").className;
    expect(cls).toContain("border-dashed");
    expect(cls).toContain("border-phase-pending");
  });

  it("outlines a completed baseline instead of filling it", () => {
    const cls = pill("baseline", "completed").className;
    expect(cls).toContain("ring-inset");
    expect(cls).toContain("ring-phase-baseline");
    expect(cls).toContain("bg-transparent");
    expect(cls).not.toContain("bg-phase-baseline");
  });

  it("stripes a completed combined phase", () => {
    const cls = pill("combined-all", "completed").className;
    expect(cls).toContain("repeating-linear-gradient");
    expect(cls).toContain("var(--phase-combined)");
  });

  it("fills a failed phase", () => {
    expect(pill("isolation-x", "failed").className).toContain("bg-phase-failed");
  });

  it("pulses a running phase on its family treatment", () => {
    const cls = pill("isolation-x", "running").className;
    expect(cls).toContain("bg-phase-isolation");
    expect(cls).toContain("animate-pulse");
  });

  it("falls back to the baseline outline for a completed name without a family", () => {
    const cls = pill("catalog-latency-50ms", "completed").className;
    expect(cls).toContain("ring-phase-baseline");
    expect(cls).not.toContain("animate-pulse");
  });

  it("falls back to the isolation fill, pulsing, for a running name without a family", () => {
    const cls = pill("catalog-latency-50ms", "running").className;
    expect(cls).toContain("bg-phase-isolation");
    expect(cls).toContain("animate-pulse");
  });
});

describe("PhasePill draining", () => {
  it("renders draining with the degraded color and a pulse (frozen services flushing)", () => {
    render(<PhasePill name="isolation-cartservice" status="draining" />);
    const el = screen.getByRole("img");
    expect(el.className).toContain("bg-status-degraded");
    expect(el.className).toContain("animate-pulse");
    expect(el.getAttribute("aria-label")).toBe("isolation-cartservice — draining");
  });
});
