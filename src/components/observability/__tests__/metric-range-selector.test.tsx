import { MetricRangeSelector } from "@/components/observability/metric-range-selector";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

describe("MetricRangeSelector", () => {
  it("names the ranges as a radio group, each read as Last …", () => {
    render(<MetricRangeSelector />);
    const group = screen.getByRole("radiogroup", { name: "Time range" });
    expect(
      within(group)
        .getAllByRole("radio")
        .map((r) => r.textContent),
    ).toEqual(["Last 5m", "Last 15m", "Last 30m", "Last 1h", "Last 6h"]);
  });

  it("checks the current range and moves with the arrow keys", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<MetricRangeSelector value="30m" onChange={onChange} />);
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.tabIndex)).toEqual([-1, -1, 0, -1, -1]);
    expect(screen.getByRole("radio", { name: "Last 30m" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    screen.getByRole("radio", { name: "Last 30m" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("1h");
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Last 1h" }));
    rerender(<MetricRangeSelector value="6h" onChange={onChange} />);
    screen.getByRole("radio", { name: "Last 6h" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("5m");
    rerender(<MetricRangeSelector value="5m" onChange={onChange} />);
    screen.getByRole("radio", { name: "Last 5m" }).focus();
    await user.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenLastCalledWith("6h");
  });

  it("turns Live on and off as a toggle", async () => {
    const onLive = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<MetricRangeSelector value="30m" onLive={onLive} />);
    const live = screen.getByRole("button", { name: "Live" });
    expect(live.getAttribute("aria-pressed")).toBe("false");
    await user.click(live);
    expect(onLive).toHaveBeenCalledTimes(1);
    rerender(<MetricRangeSelector value="30m" live onLive={onLive} />);
    expect(screen.getByRole("button", { name: "Live" }).getAttribute("aria-pressed")).toBe("true");
    for (const r of screen.getAllByRole("radio")) {
      expect(r.getAttribute("aria-checked")).toBe("false");
    }
  });

  it("hides Live when showLive is false", () => {
    render(<MetricRangeSelector showLive={false} />);
    expect(screen.queryByRole("button", { name: "Live" })).toBeNull();
  });

  it("works uncontrolled from defaultValue", async () => {
    const user = userEvent.setup();
    render(<MetricRangeSelector defaultValue="15m" options={["5m", "15m", "30m", "1h"]} />);
    expect(screen.getByRole("radio", { name: "Last 15m" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    await user.click(screen.getByRole("radio", { name: "Last 1h" }));
    expect(screen.getByRole("radio", { name: "Last 1h" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(screen.getAllByRole("radio")).toHaveLength(4);
  });

  it("keeps its visually hidden words inside the control, not against the page", () => {
    render(<MetricRangeSelector />);
    const group = screen.getByRole("radiogroup", { name: "Time range" });
    expect((group.parentElement as HTMLElement).className.split(" ")).toContain("relative");
    for (const r of screen.getAllByRole("radio"))
      expect(r.className.split(" ")).toContain("relative");
  });
});
