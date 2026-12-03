import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { render, screen } from "@testing-library/react";
import { Star } from "lucide-react";
import { describe, expect, it } from "vitest";

const GLYPHS = {
  empty: "lucide-inbox",
  "no-results": "lucide-search-x",
  "no-data": "lucide-chart-line",
  error: "lucide-circle-x",
} as const;

describe("EmptyState", () => {
  it.each(Object.keys(GLYPHS) as (keyof typeof GLYPHS)[])("%s shows its glyph", (kind) => {
    const { container } = render(<EmptyState kind={kind} title="Nothing" />);
    const glyph = container.querySelector('svg[aria-hidden="true"]');
    expect(glyph?.getAttribute("class")).toContain(GLYPHS[kind]);
  });

  it("is an alert with a destructive well for errors only", () => {
    const { container, rerender } = render(<EmptyState kind="error" title="Couldn't load rules" />);
    expect(screen.getByRole("alert").textContent).toContain("Couldn't load rules");
    expect(container.querySelector(".bg-destructive-muted")).not.toBeNull();
    rerender(<EmptyState title="No rules yet" />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(container.querySelector(".bg-muted")).not.toBeNull();
  });

  it("renders the description and both actions", () => {
    render(
      <EmptyState
        kind="no-results"
        title="No rules match"
        description="Try another filter."
        action={<Button>Clear filters</Button>}
        secondaryAction={<Button variant="ghost">New rule</Button>}
      />,
    );
    expect(screen.getByText("Try another filter.")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Clear filters" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "New rule" })).not.toBeNull();
  });

  it("takes a 16px glyph and less padding when compact, and an icon override", () => {
    const { container } = render(<EmptyState compact icon={Star} title="Nothing" />);
    const glyph = container.querySelector("svg");
    expect(glyph?.getAttribute("class")).toContain("lucide-star");
    expect(glyph?.getAttribute("class")).toContain("size-4");
    expect((container.firstChild as HTMLElement).className).toContain("py-6");
  });
});
