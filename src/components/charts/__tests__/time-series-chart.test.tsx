import {
  type ChartSeries,
  type PhaseBand,
  TimeSeriesChart,
  bandLabel,
} from "@/components/charts/time-series-chart";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

const BANDS: PhaseBand[] = [
  { from: 0, to: 120, label: "plain" },
  { from: 120, to: 240, label: "catalog-latency-50ms", kind: "fault" },
  { from: 240, to: 360, label: "plain-end" },
];

const SERIES: ChartSeries[] = [
  {
    name: "p95",
    color: 2,
    data: [
      [60, 10.5],
      [180, 364.9],
      [300, 8.4],
    ],
  },
  {
    name: "p50",
    color: 6,
    data: [
      [60, 7],
      [180, 76],
      [300, 5.8],
    ],
  },
];

function renderChart(props: Partial<React.ComponentProps<typeof TimeSeriesChart>> = {}) {
  return render(
    <TimeSeriesChart
      title="Latency"
      series={SERIES}
      bands={BANDS}
      unit="ms"
      format={(v) => v.toFixed(1)}
      {...props}
    />,
  );
}

describe("TimeSeriesChart", () => {
  it("names the plot with a summary", () => {
    renderChart();
    expect(screen.getByRole("img", { name: "Latency: p95, p50, 0s to 360s" })).toBeTruthy();
  });

  it("draws one solid or dashed line per series in its colour", () => {
    const { container } = renderChart();
    const paths = container.querySelectorAll("[data-part='series']");
    expect(paths).toHaveLength(2);
    expect(paths[0]?.getAttribute("class")).toContain("stroke-chart-2");
    expect(paths[0]?.getAttribute("stroke-dasharray")).toBeNull();
    expect(paths[1]?.getAttribute("class")).toContain("stroke-chart-6");
    expect(paths[1]?.getAttribute("stroke-dasharray")).toBe("12 4");
  });

  it("labels line ends for three series or fewer, and lists a legend in plot order otherwise", () => {
    const { container, unmount } = renderChart();
    const ends = Array.from(container.querySelectorAll("[data-part='end-label']")).map(
      (t) => t.textContent,
    );
    expect(ends.sort()).toEqual(["p50", "p95"]);
    expect(screen.queryByRole("list")).toBeNull();
    unmount();
    const four: ChartSeries[] = ["a", "b", "c", "d"].map((name, i) => ({
      name,
      data: [
        [0, i],
        [10, i + 1],
      ],
    }));
    const { container: c2 } = render(<TimeSeriesChart title="Four" series={four} />);
    const legend = screen.getByRole("list");
    expect(
      within(legend)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["a", "b", "c", "d"]);
    expect(c2.querySelectorAll("[data-part='end-label']")).toHaveLength(0);
  });

  it("draws a band per phase and tints the fault band", () => {
    const { container } = renderChart();
    const bands = container.querySelectorAll("[data-part='band']");
    expect(bands).toHaveLength(3);
    const rects = Array.from(bands).map((b) => b.querySelector("rect")?.getAttribute("class"));
    expect(rects.filter((c) => c?.includes("fill-chart-2/[0.12]"))).toHaveLength(1);
    expect(bands[0]?.querySelector("text")?.textContent).toBe("plain");
    expect(bands[0]?.querySelector("text")?.getAttribute("class")).not.toContain("uppercase");
  });

  it("starts the y axis at zero with round ticks", () => {
    const { container } = renderChart();
    const ticks = Array.from(container.querySelectorAll("[data-part='y-tick']")).map(
      (t) => t.textContent,
    );
    expect(ticks).toEqual(["0", "100", "200", "300", "400"]);
  });

  it("moves the readout with the keyboard and announces it", async () => {
    const user = userEvent.setup();
    const { container } = renderChart();
    const plot = screen.getByRole("img", { name: /Latency/ });
    plot.focus();
    await user.keyboard("{ArrowRight}");
    const readout = container.querySelector("[data-part='readout']") as HTMLElement;
    expect(readout.textContent).toContain("60s · plain");
    expect(readout.textContent).toContain("10.5 ms");
    const live = container.querySelector("[aria-live='polite']") as HTMLElement;
    expect(plot.contains(live)).toBe(false);
    expect(live.textContent).toBe("60s · plain: p95 10.5 ms, p50 7.0 ms");
    await user.keyboard("{End}");
    expect(live.textContent).toContain("300s · plain-end");
    await user.keyboard("{Escape}");
    expect(container.querySelector("[data-part='readout']")).toBeNull();
    expect(live.textContent).toBe("");
  });

  it("keeps the recorded precision in the readout and the table", async () => {
    const user = userEvent.setup();
    renderChart();
    const toggle = screen.getByRole("button", { name: "View as table" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Hide table" }).getAttribute("aria-expanded")).toBe(
      "true",
    );
    const region = screen.getByRole("region", { name: "Latency, data" });
    const table = within(region).getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Time", "p95 (ms)", "p50 (ms)"]);
    expect(within(table).getByText("364.9")).toBeTruthy();
    expect(within(table).queryByText("365")).toBeNull();
    expect(within(table).getByText("60s · plain")).toBeTruthy();
    expect(within(table).getByText("7.0")).toBeTruthy();
  });

  it("keeps its size while loading, empty or failed", () => {
    const { container, rerender } = renderChart({ loading: true });
    expect(container.querySelector("[aria-busy='true']")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    rerender(<TimeSeriesChart title="Latency" series={[]} />);
    expect(screen.getByText("No samples in this range")).toBeTruthy();
    rerender(<TimeSeriesChart title="Latency" series={SERIES} error="Prometheus is down" />);
    const alert = screen.getByRole("alert");
    expect(within(alert).getByText("Couldn't load this panel")).toBeTruthy();
  });

  it("takes its own words for the empty state", () => {
    const { rerender } = render(<TimeSeriesChart title="Errors" series={[]} />);
    expect(screen.getByText("Pick a longer range, or start a run to record data.")).toBeTruthy();
    rerender(
      <TimeSeriesChart
        title="Errors"
        series={[]}
        empty="No measured value"
        emptyDescription="No finished phase reported this."
      />,
    );
    expect(screen.getByText("No measured value")).toBeTruthy();
    expect(screen.getByText("No finished phase reported this.")).toBeTruthy();
    expect(screen.queryByText(/Pick a longer range/)).toBeNull();
  });

  it("shows the Simulated badge when simulated", () => {
    renderChart({ simulated: true });
    expect(screen.getByText("Simulated")).toBeTruthy();
  });

  it("spans the bands when samples start later", () => {
    const { container } = renderChart();
    const first = container.querySelector("[data-part='band'] rect");
    expect(first?.getAttribute("x")).toBe("44");
  });

  it("follows the pointer", () => {
    const { container } = renderChart();
    const plot = screen.getByRole("img", { name: /Latency/ });
    // jsdom has no PointerEvent; a MouseEvent of that type carries clientX.
    plot.getBoundingClientRect = () => ({ left: 0, width: 640 }) as DOMRect;
    fireEvent(plot, new MouseEvent("pointermove", { bubbles: true, clientX: 600 }));
    expect(container.querySelector("[data-part='readout']")?.textContent).toContain("plain-end");
    fireEvent.pointerLeave(plot);
    expect(container.querySelector("[data-part='readout']")).toBeNull();
  });

  it("marks every sample, so a series with one sample still shows", () => {
    const { container } = render(
      <TimeSeriesChart
        title="Latency"
        series={[{ name: "p95", color: 2, data: [[60, 39.5]] }]}
        bands={BANDS}
        unit="ms"
      />,
    );
    const marks = container.querySelectorAll("[data-part='sample']");
    expect(marks).toHaveLength(1);
    expect(marks[0]?.getAttribute("r")).toBe("3");
    expect(marks[0]?.getAttribute("class")).toContain("fill-chart-2");
    expect(marks[0]?.getAttribute("class")).toContain("stroke-card");
    const { container: c2 } = renderChart();
    expect(c2.querySelectorAll("[data-part='sample']")).toHaveLength(6);
  });

  it("leaves a band too narrow for its name unlabelled, so labels never overlap", () => {
    const { container } = render(
      <TimeSeriesChart
        title="Latency"
        series={[
          {
            name: "p95",
            data: [
              [2, 10],
              [600, 20],
            ],
          },
        ]}
        bands={[
          { from: 0, to: 5, label: "baseline" },
          { from: 5, to: 605, label: "isolation-shippingservice" },
        ]}
      />,
    );
    const labels = Array.from(container.querySelectorAll("[data-part='band-label']")).map(
      (t) => t.textContent,
    );
    expect(labels).toHaveLength(1);
    expect(labels[0]?.startsWith("isolation")).toBe(true);
  });

  it("cuts a band label to the band's width", () => {
    expect(bandLabel("catalog-latency-50ms", 60)).toBe("catalog…");
    expect(bandLabel("plain", 60)).toBe("plain");
    expect(bandLabel("baseline", 20)).toBeNull();
  });
});
