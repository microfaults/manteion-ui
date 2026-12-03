import { StatCard } from "@/components/stat-card";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("StatCard", () => {
  it("sets tabular figures on the value only, since the body no longer does", () => {
    render(<StatCard label="Request rate" value="412 req/s" footer="faults-lab · last 5 min" />);
    expect(screen.getByText("412 req/s").className).toContain("tabular-nums");
    expect(screen.getByText("faults-lab · last 5 min").className).not.toContain("tabular-nums");
  });

  it("sets the label in mono-label caps and the value in display type", () => {
    render(<StatCard label="Worst p99" value="366.3" />);
    const label = screen.getByText("Worst p99").className.split(" ");
    for (const c of ["font-mono", "text-mono-label", "uppercase", "text-muted-foreground"]) {
      expect(label).toContain(c);
    }
    expect(screen.getByText("366.3").className).toContain("text-display");
  });

  it("puts the unit after the value in muted text", () => {
    render(<StatCard label="p95" value="10.5" unit="ms" />);
    const unit = screen.getByText("ms");
    expect(unit.className).toContain("text-muted-foreground");
    expect(unit.previousSibling?.textContent ?? unit.parentElement?.firstChild?.textContent).toBe(
      "10.5",
    );
  });

  it("colours the change by tone: up good and down bad by default, tone overrides, flat neutral", () => {
    const { rerender } = render(
      <StatCard label="p95" value="364.9" delta={{ value: "+354.4 ms", direction: "up" }} />,
    );
    expect(screen.getByText("+354.4 ms").className).toContain("text-status-healthy");
    rerender(<StatCard label="p95" value="8.4" delta={{ value: "−2.1 ms", direction: "down" }} />);
    expect(screen.getByText("−2.1 ms").className).toContain("text-status-down");
    rerender(
      <StatCard
        label="p95"
        value="364.9"
        delta={{ value: "+354.4 ms", direction: "up", tone: "bad" }}
      />,
    );
    expect(screen.getByText("+354.4 ms").className).toContain("text-status-down");
    rerender(<StatCard label="p95" value="8" delta={{ value: "0 ms", direction: "flat" }} />);
    expect(screen.getByText("0 ms").className).toContain("text-muted-foreground");
  });

  it("shows the Simulated badge in place of the icon", () => {
    render(<StatCard label="Requests" value="817" icon={<span>ICON</span>} simulated />);
    expect(screen.getByText("Simulated")).toBeTruthy();
    expect(screen.queryByText("ICON")).toBeNull();
  });

  it("loads, empties and fails in place", () => {
    const { container, rerender } = render(<StatCard label="Requests" value="817" loading />);
    expect(container.querySelector("[aria-busy='true']")).toBeTruthy();
    expect(screen.queryByText("817")).toBeNull();
    rerender(<StatCard label="Requests" value="817" empty />);
    expect(screen.getByRole("img", { name: "No data" }).textContent).toBe("—");
    expect(screen.getByText("No data for this range")).toBeTruthy();
    rerender(<StatCard label="Requests" value="817" error="Couldn't load results" />);
    expect(screen.getByRole("img", { name: "No data" }).textContent).toBe("—");
    expect(screen.getByText("Couldn't load results").className).toContain("text-destructive");
  });

  it("ignores accent", () => {
    const { container } = render(<StatCard label="Requests" value="817" accent="red" />);
    expect(container.innerHTML).not.toMatch(/status-down|bg-primary|h-0\.5/);
  });

  it("keeps a long footer to one truncating line with the full text in its title", () => {
    const long = "OTel span errors + HTTP 4xx/5xx · platform total · last 30m";
    render(
      <StatCard
        label="Error rate"
        value="0.31%"
        delta={{ value: "+0.1%", direction: "up" }}
        footer={long}
      />,
    );
    const footer = screen.getByText(long);
    expect(footer.className.split(" ")).toContain("truncate");
    expect(footer.getAttribute("title")).toBe(long);
    const row = footer.parentElement as HTMLElement;
    expect(row.className).toContain("flex-nowrap");
    expect(row.className).not.toContain("flex-wrap ");
    // The row and the card's one column are width-constrained, so the footer
    // truncates inside the card instead of running past its edge on a phone.
    expect(row.className.split(" ")).toContain("min-w-0");
    const card = row.parentElement as HTMLElement;
    expect(card.className).toContain("grid-cols-[minmax(0,1fr)]");
  });
});
