import { CacheBoxBadge, StatusBadge } from "@/components/services/service-badges";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

// An instance's status shows its glyph and its word on the status tint:
// colour is never the only signal.
const CASES = [
  { status: "alive", icon: "lucide-circle-check", tone: "healthy" },
  { status: "stale", icon: "lucide-triangle-alert", tone: "degraded" },
  { status: "dead", icon: "lucide-circle-x", tone: "down" },
] as const;

describe("StatusBadge", () => {
  it.each(CASES)(
    "$status shows the $tone glyph, the word and the tint",
    ({ status, icon, tone }) => {
      render(<StatusBadge status={status} />);
      const badge = screen.getByText(status);
      const glyphs = badge.querySelectorAll('svg[aria-hidden="true"]');
      expect(glyphs).toHaveLength(1);
      expect(glyphs[0]?.getAttribute("class")).toContain(icon);
      expect(badge.className).toContain(`bg-status-${tone}-muted`);
      expect(badge.className).toContain(`text-status-${tone}`);
      expect(badge.className).not.toMatch(/\/(15|30)\b/);
    },
  );

  it("shows a dash and no glyph when the status is unknown", () => {
    const { container } = render(<StatusBadge status={undefined} />);
    expect(screen.getByText("—")).toBeTruthy();
    expect(container.querySelector("svg")).toBeNull();
  });
});

describe("CacheBoxBadge", () => {
  it("uses the primary-muted tint, not an opacity fill", () => {
    render(<CacheBoxBadge />);
    const badge = screen.getByText("cache-box");
    expect(badge.className).toContain("bg-primary-muted");
    expect(badge.className).toContain("text-primary");
  });
});
