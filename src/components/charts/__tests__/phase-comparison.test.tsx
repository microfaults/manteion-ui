import { type ComparedPhase, PhaseComparison } from "@/components/charts/phase-comparison";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

const PHASES: ComparedPhase[] = [
  { label: "plain", value: 10.5 },
  { label: "catalog-latency-50ms", value: 364.9, kind: "fault" },
  { label: "plain-end", value: 8.4 },
];

const texts = (container: HTMLElement, part: string) =>
  Array.from(container.querySelectorAll(`[data-part='${part}']`)).map((t) => t.textContent);

describe("PhaseComparison", () => {
  it("prints every value at its recorded precision", () => {
    const { container } = render(<PhaseComparison title="browse p95" phases={PHASES} />);
    expect(texts(container, "bar-value")).toEqual(["10.5 ms", "364.9 ms", "8.4 ms"]);
    expect(container.textContent).not.toContain("365 ");
  });

  it("names the chart with every value and its change against the first phase", () => {
    render(<PhaseComparison title="browse p95" phases={PHASES} />);
    const chart = screen.getByRole("img", { name: /^browse p95\./ });
    const name = chart.getAttribute("aria-label") ?? "";
    expect(name).toContain("plain: 10.5 ms");
    expect(name).toContain("catalog-latency-50ms: 364.9 ms, +354.4 ms vs plain");
    expect(name).toContain("plain-end: 8.4 ms, −2.1 ms vs plain");
  });

  it("draws plain bars outlined, the fault bar solid and pending bars dashed", () => {
    const { container } = render(
      <PhaseComparison
        title="browse p95"
        phases={[PHASES[0] as ComparedPhase, PHASES[1] as ComparedPhase, { label: "plain-end" }]}
      />,
    );
    const plain = container.querySelector("[data-kind='plain']");
    const fault = container.querySelector("[data-kind='fault']");
    const pending = container.querySelector("[data-kind='pending']");
    expect(plain?.getAttribute("class")).toContain("stroke-phase-baseline");
    expect(fault?.getAttribute("class")).toContain("fill-chart-2");
    expect(pending?.getAttribute("class")).toContain("stroke-phase-pending");
    expect(pending?.getAttribute("stroke-dasharray")).toBeTruthy();
    expect(texts(container, "bar-value")[2]).toBe("—");
    expect(screen.getByRole("img", { name: "plain-end: not measured yet" })).toBeTruthy();
    expect(screen.getByText("Not run yet")).toBeTruthy();
  });

  it("shows the readout on a focused bar", async () => {
    const user = userEvent.setup();
    const { container } = render(<PhaseComparison title="browse p95" phases={PHASES} />);
    await user.tab();
    await user.tab();
    expect(document.activeElement?.getAttribute("aria-label")).toContain("catalog-latency-50ms");
    const readout = container.querySelector("[data-part='readout']") as HTMLElement;
    expect(readout.textContent).toContain("vs plain");
    expect(readout.textContent).toContain("+354.4 ms");
  });

  it("lists the legend and the caption", () => {
    render(
      <PhaseComparison
        title="browse p95"
        phases={PHASES}
        caption="3 × 120 s, replayed fast"
        subtitle="Recorded on 2026-08-25"
      />,
    );
    expect(screen.getByText("Plain, no fault")).toBeTruthy();
    expect(screen.getByText("Fault injected")).toBeTruthy();
    expect(screen.queryByText("Not run yet")).toBeNull();
    expect(screen.getByText("3 × 120 s, replayed fast")).toBeTruthy();
    expect(screen.getByText("Recorded on 2026-08-25")).toBeTruthy();
  });

  it("keeps its size while loading or empty", () => {
    const { container, rerender } = render(
      <PhaseComparison title="browse p95" phases={PHASES} loading />,
    );
    expect(container.querySelector("[aria-busy='true']")).toBeTruthy();
    rerender(<PhaseComparison title="browse p95" phases={[]} />);
    expect(screen.getByText("No completed phases yet")).toBeTruthy();
    expect(screen.getByText("Bars appear as each phase finishes.")).toBeTruthy();
  });

  it("starts the axis at zero", () => {
    const { container } = render(<PhaseComparison title="browse p95" phases={PHASES} />);
    expect(texts(container, "y-tick")[0]).toBe("0");
  });

  it("shows the Simulated badge when simulated", () => {
    render(<PhaseComparison title="browse p95" phases={PHASES} simulated />);
    expect(screen.getByText("Simulated")).toBeTruthy();
  });
});
