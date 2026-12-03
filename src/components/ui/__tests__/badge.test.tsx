import { Badge, badgeVariants } from "@/components/ui/badge";
import { render, screen } from "@testing-library/react";
import { Tag } from "lucide-react";
import { describe, expect, it } from "vitest";

const STATUSES = ["healthy", "degraded", "down", "unknown"] as const;
const ICONS = {
  healthy: "lucide-circle-check",
  degraded: "lucide-triangle-alert",
  down: "lucide-circle-x",
  unknown: "lucide-circle-dashed",
} as const;

describe("Badge", () => {
  it.each(STATUSES)("status-%s renders a StatusPill: glyph, word and the muted tint", (s) => {
    render(<Badge variant={`status-${s}`}>{s}</Badge>);
    const pill = screen.getByText(s).parentElement as HTMLElement;
    const glyphs = pill.querySelectorAll('svg[aria-hidden="true"]');
    expect(glyphs).toHaveLength(1);
    expect(glyphs[0]?.getAttribute("class")).toContain(ICONS[s]);
    expect(pill.className).toContain(`bg-status-${s}-muted`);
    expect(pill.className).toContain(`text-status-${s}`);
    expect(pill.className).not.toMatch(/\/(15|30)\b/);
  });

  it("a status variant forwards its other props to the pill", () => {
    render(
      <Badge variant="status-down" id="svc-state" title="since 12:04" aria-live="polite">
        Down
      </Badge>,
    );
    const pill = screen.getByText("Down").parentElement as HTMLElement;
    expect(pill.id).toBe("svc-state");
    expect(pill.getAttribute("title")).toBe("since 12:04");
    expect(pill.getAttribute("aria-live")).toBe("polite");
    expect(pill.getAttribute("data-status-kind")).toBe("down");
  });

  it("a status variant with no children shows the status's word", () => {
    render(<Badge variant="status-degraded" />);
    expect(screen.getByText("Degraded")).toBeTruthy();
  });

  it("non-status variants render no glyph unless given an icon", () => {
    const { container, rerender } = render(<Badge variant="secondary">draft</Badge>);
    expect(container.querySelector("svg")).toBeNull();
    rerender(
      <Badge variant="neutral" icon={Tag}>
        draft
      </Badge>,
    );
    const icon = container.querySelector("svg");
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText("draft").tagName).toBe("SPAN");
  });

  it("defaults to neutral, and maps default to primary and secondary to neutral", () => {
    expect(badgeVariants({})).toContain("bg-muted text-foreground");
    expect(badgeVariants({ variant: "secondary" })).toContain("bg-muted text-foreground");
    expect(badgeVariants({ variant: "default" })).toContain("bg-primary-muted text-primary");
    expect(badgeVariants({ variant: "primary" })).toContain("bg-primary-muted text-primary");
    expect(badgeVariants({ variant: "destructive" })).toContain(
      "bg-destructive-muted text-destructive",
    );
    expect(badgeVariants({ variant: "outline" })).toContain("border-border-strong");
  });

  it("count is a mono pill; mono badges use 11px mono text", () => {
    expect(badgeVariants({ variant: "count" })).toContain("rounded-full");
    expect(badgeVariants({ variant: "count" })).toContain("font-mono");
    expect(badgeVariants({ mono: true })).toContain("font-mono text-[11px]");
  });

  it("simulated reads Simulated by default", () => {
    render(<Badge variant="simulated" />);
    expect(screen.getByText("Simulated").className).toContain("border-border-strong");
  });

  it("has no hover state: badges are not interactive", () => {
    for (const variant of [
      "neutral",
      "default",
      "secondary",
      "destructive",
      "outline",
      "primary",
      "count",
      "simulated",
    ] as const) {
      expect(badgeVariants({ variant })).not.toContain("hover:");
    }
  });
});
