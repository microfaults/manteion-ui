import { PhasePill, phaseFamily } from "@/components/phase-pill";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

// Families differ in shape: baseline is an outline, isolation solid, combined
// striped; pending and skipped are dashed. Statuses show a glyph.
function pill(
  name: string,
  status: Parameters<typeof PhasePill>[0]["status"],
  family?: Parameters<typeof PhasePill>[0]["family"],
) {
  render(<PhasePill name={name} status={status} family={family} />);
  return screen.getByRole("img");
}

const glyphClass = (el: HTMLElement) => el.querySelector("svg")?.getAttribute("class") ?? "";

describe("phaseFamily", () => {
  it("reads the family from the name's prefix, else baseline", () => {
    expect(phaseFamily("isolation-productcatalog")).toBe("isolation");
    expect(phaseFamily("combined-all")).toBe("combined");
    expect(phaseFamily("baseline-2")).toBe("baseline");
    expect(phaseFamily("catalog-latency-50ms")).toBe("baseline");
  });
});

describe("PhasePill", () => {
  it("is an image named by the phase and its status", () => {
    expect(pill("isolation-cartservice", "draining").getAttribute("aria-label")).toBe(
      "isolation-cartservice, draining",
    );
  });

  it("fills free-form isolation-* names with the isolation family", () => {
    expect(pill("isolation-productcatalog", "completed").className).toContain("bg-phase-isolation");
  });

  it("fills paused in the degraded tone with a pause glyph", () => {
    const el = pill("isolation-productcatalog", "paused");
    expect(el.className).toContain("bg-status-degraded");
    expect(glyphClass(el)).toContain("lucide-pause");
  });

  it("renders skipped dashed like a not-run phase, with a skip glyph", () => {
    const el = pill("combined", "skipped");
    expect(el.className).toContain("border-dashed");
    expect(el.className).toContain("border-phase-pending");
    expect(el.className).not.toContain("bg-phase-pending");
    expect(glyphClass(el)).toContain("lucide-skip-forward");
  });

  it("renders pending dashed, without a glyph", () => {
    const el = pill("isolation-x", "pending");
    expect(el.className).toContain("border-dashed");
    expect(el.className).toContain("border-phase-pending");
    expect(el.querySelector("svg")).toBeNull();
  });

  it("outlines a completed baseline instead of filling it, without a glyph", () => {
    const el = pill("baseline", "completed");
    expect(el.className).toContain("ring-inset");
    expect(el.className).toContain("ring-phase-baseline");
    expect(el.className).toContain("bg-transparent");
    expect(el.className).not.toContain("bg-phase-baseline");
    expect(el.querySelector("svg")).toBeNull();
  });

  it("stripes a completed combined phase", () => {
    const cls = pill("combined-all", "completed").className;
    expect(cls).toContain("repeating-linear-gradient");
    expect(cls).toContain("var(--phase-combined)");
  });

  it("fills a failed phase and marks it with an x", () => {
    const el = pill("isolation-x", "failed");
    expect(el.className).toContain("bg-phase-failed");
    expect(glyphClass(el)).toContain("lucide-x");
  });

  it("pulses a running phase on its family treatment, with a turning glyph", () => {
    const el = pill("isolation-x", "running");
    expect(el.className).toContain("bg-phase-isolation");
    expect(el.className).toContain("animate-pulse");
    expect(glyphClass(el)).toContain("lucide-loader-circle");
    expect(glyphClass(el)).toContain("animate-spin");
  });

  it("falls back to the baseline outline for a completed name without a family", () => {
    const cls = pill("catalog-latency-50ms", "completed").className;
    expect(cls).toContain("ring-phase-baseline");
    expect(cls).not.toContain("animate-pulse");
  });

  it("draws a running name without a family as a pulsing baseline outline with a turning glyph", () => {
    const el = pill("catalog-latency-50ms", "running");
    expect(el.className).toContain("ring-phase-baseline");
    expect(el.className).not.toContain("bg-phase-isolation");
    expect(el.className).toContain("animate-pulse");
    expect(glyphClass(el)).toContain("animate-spin");
  });

  it("takes an explicit family over the name's", () => {
    expect(pill("catalog-latency-50ms", "completed", "isolation").className).toContain(
      "bg-phase-isolation",
    );
  });

  it("draws draining in the degraded tone with an hourglass, without a pulse", () => {
    const el = pill("isolation-cartservice", "draining");
    expect(el.className).toContain("bg-status-degraded");
    expect(el.className).not.toContain("animate-pulse");
    expect(glyphClass(el)).toContain("lucide-hourglass");
  });
});

describe("PhasePill chip", () => {
  it("shows the name as text and the status for screen readers", () => {
    const { container } = render(
      <PhasePill name="isolation-cartservice" status="failed" showLabel />,
    );
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("isolation-cartservice")).toBeTruthy();
    expect(screen.getByText(", failed").className).toContain("sr-only");
    const glyph = container.querySelector("svg");
    expect(glyph?.getAttribute("class")).toContain("text-phase-failed");
  });
});
