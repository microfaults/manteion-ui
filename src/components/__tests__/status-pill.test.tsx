import { StatusPill } from "@/components/status-pill";
import type { StatusPillKind } from "@/lib/status-kinds";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

const KINDS: [StatusPillKind, string, string | null][] = [
  ["healthy", "Healthy", "lucide-circle-check"],
  ["completed", "Completed", "lucide-circle-check"],
  ["degraded", "Degraded", "lucide-triangle-alert"],
  ["paused", "Paused", "lucide-circle-pause"],
  ["down", "Down", "lucide-circle-x"],
  ["failed", "Failed", "lucide-circle-x"],
  ["unknown", "Unknown", "lucide-circle-dashed"],
  ["pending", "Pending", "lucide-circle-dashed"],
  ["stopped", "Stopped", "lucide-square"],
  ["running", "Running", "lucide-loader-circle"],
  ["live", "Live", null],
];

describe("StatusPill", () => {
  it.each(KINDS)("%s shows its glyph and the word %s", (kind, word, glyph) => {
    const { container } = render(<StatusPill kind={kind} />);
    expect(screen.getByText(word)).toBeTruthy();
    const svg = container.querySelector("svg");
    if (glyph) {
      expect(svg?.getAttribute("class")).toContain(glyph);
      expect(svg?.getAttribute("aria-hidden")).toBe("true");
    } else {
      expect(svg).toBeNull();
    }
  });

  it("tints by tone; running is primary on primary-muted", () => {
    const { container, rerender } = render(<StatusPill kind="failed" />);
    expect((container.firstChild as HTMLElement).className).toContain(
      "bg-status-down-muted text-status-down",
    );
    rerender(<StatusPill kind="running" />);
    expect((container.firstChild as HTMLElement).className).toContain(
      "bg-primary-muted text-primary",
    );
  });

  it("takes a label override, as text", () => {
    render(<StatusPill kind="paused" label="Draining" />);
    expect(screen.getByText("Draining")).toBeTruthy();
    expect(screen.queryByText("Paused")).toBeNull();
  });

  it("plain drops the tint and colours the glyph", () => {
    const { container } = render(<StatusPill kind="healthy" variant="plain" />);
    const root = container.firstChild as HTMLElement;
    expect(root.className).not.toContain("bg-status-healthy-muted");
    expect(root.className).toContain("text-foreground");
    expect(container.querySelector("svg")?.getAttribute("class")).toContain("text-status-healthy");
  });

  it("hideLabel keeps the word for screen readers", () => {
    render(<StatusPill kind="down" variant="plain" hideLabel />);
    expect(screen.getByText("Down").className).toContain("sr-only");
  });

  it("running spins its glyph and live pulses its dot", () => {
    const { container, rerender } = render(<StatusPill kind="running" />);
    expect(container.querySelector("svg")?.getAttribute("class")).toContain("animate-spin");
    rerender(<StatusPill kind="live" />);
    expect(container.querySelector("span[aria-hidden]")?.className).toContain("animate-pulse");
  });
});
