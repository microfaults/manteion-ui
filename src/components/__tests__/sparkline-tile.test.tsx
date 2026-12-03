import { ObservabilityCard } from "@/components/observability-card";
import { SparklineTile } from "@/components/sparkline-tile";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("SparklineTile", () => {
  it("shows the label, the value with its unit, the footer and the badge", () => {
    render(
      <SparklineTile
        label="Request rate"
        value="104"
        unit="req/s"
        footer="platform total · last 30m"
        data={[1, 3, 2]}
        simulated
      />,
    );
    expect(screen.getByText("Request rate")).toBeTruthy();
    expect(screen.getByText("104")).toBeTruthy();
    expect(screen.getByText("req/s")).toBeTruthy();
    expect(screen.getByText("platform total · last 30m")).toBeTruthy();
    expect(screen.getByText("Simulated")).toBeTruthy();
  });

  it("draws a decorative sparkline: one line and a dot on the latest sample", () => {
    const { container } = render(
      <SparklineTile label="Errors" value="0.31%" data={[1, 2, 3]} series={4} />,
    );
    const svg = container.querySelector("svg") as SVGSVGElement;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    const lines = svg.querySelectorAll("[data-part='line']");
    expect(lines).toHaveLength(1);
    expect(lines[0]?.getAttribute("class")).toContain("stroke-chart-4");
    expect(svg.querySelectorAll("[data-part='dot']")).toHaveLength(1);
  });

  it("colours the change neutral by default", () => {
    render(<SparklineTile label="p99" value="148" delta={{ value: "+2 ms", direction: "up" }} />);
    expect(screen.getByText("+2 ms").className).toContain("text-muted-foreground");
  });

  it("loads in place", () => {
    const { container } = render(<SparklineTile label="p99" value="148" loading />);
    expect(container.querySelector("[aria-busy='true']")).toBeTruthy();
    expect(screen.queryByText("148")).toBeNull();
  });

  it("keeps its height when empty, with a dashed baseline", () => {
    const { container } = render(<SparklineTile label="p99" value="148" empty />);
    expect(screen.getByRole("img", { name: "No data" }).textContent).toBe("—");
    expect(screen.getByText("No data for this range")).toBeTruthy();
    const baseline = container.querySelector("[data-part='baseline']");
    expect(baseline?.className).toContain("border-dashed");
  });

  it("puts the action top right", () => {
    render(<SparklineTile label="p99" value="148" action={<a href="#x">Open</a>} />);
    const link = screen.getByRole("link", { name: "Open" });
    expect(link.closest("div")?.textContent).toContain("p99");
  });
});

describe("ObservabilityCard", () => {
  it("renders through SparklineTile", () => {
    render(
      <ObservabilityCard
        title="Request rate"
        subtitle="platform total · last 30m"
        valueHint="stable"
        value="104"
        trend={[1, 2]}
      />,
    );
    expect(screen.getByText("Request rate").className).toContain("text-mono-label");
    expect(screen.getByText("104")).toBeTruthy();
    expect(screen.getByText("platform total · last 30m · stable")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keeps a long footer to one truncating line with the full text in its title", () => {
    const long = "OTel span errors + HTTP 4xx/5xx · platform total · last 30m";
    render(<SparklineTile label="Error rate" value="0.31" unit="%" footer={long} data={[1, 2]} />);
    const footer = screen.getByText(long);
    expect(footer.className.split(" ")).toContain("truncate");
    expect(footer.getAttribute("title")).toBe(long);
    const row = footer.parentElement as HTMLElement;
    expect(row.className).toContain("flex-nowrap");
    // Width-constrained, so the footer truncates inside the tile.
    expect(row.className.split(" ")).toContain("min-w-0");
    expect((row.parentElement as HTMLElement).className).toContain("grid-cols-[minmax(0,1fr)]");
  });
});
