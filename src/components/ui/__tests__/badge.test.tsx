import { Badge, badgeVariants } from "@/components/ui/badge";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

const STATUSES = ["healthy", "degraded", "down"] as const;
const ICONS = {
  healthy: "lucide-circle-check",
  degraded: "lucide-triangle-alert",
  down: "lucide-circle-x",
} as const;

describe("Badge", () => {
  it.each(STATUSES)("status-%s shows its glyph, its word and the muted tint", (s) => {
    render(<Badge variant={`status-${s}`}>{s}</Badge>);
    const badge = screen.getByText(s);
    const glyphs = badge.querySelectorAll('svg[aria-hidden="true"]');
    expect(glyphs).toHaveLength(1);
    expect(glyphs[0]?.getAttribute("class")).toContain(ICONS[s]);
    expect(badge.className).toContain(`bg-status-${s}-muted`);
    expect(badge.className).toContain(`text-status-${s}`);
    expect(badge.className).toContain("border-transparent");
    expect(badge.className).not.toMatch(/\/(15|30)\b/);
  });

  it("shows the glyph, not a dot, on a status variant", () => {
    const { container } = render(
      <Badge variant="status-healthy" dot>
        completed
      </Badge>,
    );
    expect(container.querySelector("span.rounded-full")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("keeps the dot on non-status variants", () => {
    const { container } = render(
      <Badge variant="secondary" dot>
        draft
      </Badge>,
    );
    expect(container.querySelector("span.rounded-full")).not.toBeNull();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("has no hover state: badges are not interactive", () => {
    for (const variant of [
      "default",
      "secondary",
      "destructive",
      "outline",
      "status-healthy",
      "status-degraded",
      "status-down",
    ] as const) {
      expect(badgeVariants({ variant })).not.toContain("hover:");
    }
  });
});
