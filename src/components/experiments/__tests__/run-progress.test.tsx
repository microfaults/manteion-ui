import { RunProgress } from "@/components/experiments/run-progress";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { byTextContent } from "@/test-utils/text";
import type { Experiment, PhaseSummary } from "@/types/api";
import { act, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ IS_MOCK: false }));
vi.mock("@/lib/api", () => ({
  experimentsApi: { getPhaseStatus: vi.fn(), getPhaseResults: vi.fn() },
  zeusRunsApi: { getRunStats: vi.fn() },
}));

const START = Date.parse("2026-06-01T00:00:00Z");
const phase = (id: string, name: string, position: number, over: Partial<PhaseSummary>) =>
  ({
    id,
    name,
    position,
    status: "pending",
    workflows: [{ workflow_id: "wf-browse", vus: 10, duration_sec: 120 }],
    frozen_services: [],
    rule_ids: [],
    ...over,
  }) as PhaseSummary;

const EXP: Experiment = {
  id: "exp-1",
  name: "sample",
  status: "running",
  targeted_services: [],
  created_at: "2026-06-01T00:00:00Z",
  started_at: "2026-06-01T00:00:00Z",
  // Out of order on purpose: the track follows position.
  phases: [
    phase("ph-3", "plain-end", 2, {}),
    phase("ph-1", "plain", 0, {
      status: "completed",
      started_at: "2026-06-01T00:00:00Z",
      completed_at: "2026-06-01T00:02:00Z",
    }),
    phase("ph-2", "catalog-latency-50ms", 1, {
      status: "running",
      started_at: new Date(START + 120_000).toISOString(),
      rule_ids: ["rule-014"],
    }),
  ],
};

describe("RunProgress", () => {
  it("draws one pill per phase in run order, each linked to its phase", async () => {
    renderWithRouter(<RunProgress experiment={EXP} now={START + 120_000 + 45_600} />);
    const track = await screen.findByRole("list", { name: "Phases in run order" });
    const pills = within(track).getAllByRole("img");
    expect(pills.map((p) => p.getAttribute("aria-label"))).toEqual([
      "plain, completed",
      "catalog-latency-50ms, running",
      "plain-end, pending",
    ]);
    expect(
      within(track)
        .getAllByRole("link")
        .map((a) => a.getAttribute("href")),
    ).toEqual(["/phases/ph-1", "/phases/ph-2", "/phases/ph-3"]);
  });

  it("names the active phase and gives its progress as text, not only a bar", async () => {
    renderWithRouter(<RunProgress experiment={EXP} now={START + 120_000 + 45_600} />);
    expect(
      await screen.findByText(byTextContent(/^Phase 2 of 3 · catalog-latency-50ms$/)),
    ).toBeTruthy();
    expect(screen.getByText("Running")).toBeTruthy();
    expect(screen.getByText(byTextContent(/^45 s \/ 2 min · 38%/))).toBeTruthy();
    const bar = screen.getByRole("progressbar", { name: "catalog-latency-50ms progress" });
    expect((bar as HTMLProgressElement).value).toBe(38);
  });

  it("renders nothing when no phase is in flight", () => {
    const { container } = renderWithRouter(
      <RunProgress experiment={{ ...EXP, phases: [EXP.phases[0] as PhaseSummary] }} />,
    );
    expect(container.querySelector("[aria-label='Run progress']")).toBeNull();
  });

  it("counts the elapsed time up every second between polls when given no clock", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      vi.setSystemTime(START + 120_000 + 3_000);
      renderWithRouter(<RunProgress experiment={EXP} />);
      const line = await screen.findByText(byTextContent(/^\d+ s \/ 2 min/));
      const seconds = () => Number(/^(\d+) s/.exec(line.textContent ?? "")?.[1]);
      const first = seconds();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2_000);
      });
      expect(seconds()).toBeGreaterThanOrEqual(first + 2);
    } finally {
      vi.useRealTimers();
    }
  });
});
