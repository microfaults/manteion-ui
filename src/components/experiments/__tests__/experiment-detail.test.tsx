import { ExperimentDetail } from "@/components/experiments/experiment-detail";
import { byTextContent } from "@/test-utils/text";
import type { Experiment } from "@/types/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ isMock: false }));
vi.mock("@/lib/env", () => ({
  get IS_MOCK() {
    return env.isMock;
  },
}));

// The mock engine's provenance: which phases replayed the recorded figures.
const engine = vi.hoisted(() => ({ recorded: new Set<string>() }));
vi.mock("@/lib/api/mock-experiments", () => ({
  isEngineDrivenPhase: () => false,
  isRecordedPhase: (id: string) => engine.recorded.has(id),
}));

vi.mock("@/lib/api", () => ({
  experimentsApi: {
    getExperiment: vi.fn(),
    getExperimentResults: vi.fn(),
    getPhaseResults: vi.fn(),
    workflowIdsForExperiment: (e: Experiment) => [
      ...new Set(e.phases.flatMap((p) => p.workflows.map((w) => w.workflow_id))),
    ],
    startPhase: vi.fn(),
    startExperiment: vi.fn(),
    pauseExperiment: vi.fn(),
    resumeExperiment: vi.fn(),
    cancelExperiment: vi.fn(),
    stopExperiment: vi.fn(),
    deleteExperiment: vi.fn(),
  },
  phasesApi: {
    pausePhase: vi.fn(),
    resumePhase: vi.fn(),
    stopPhase: vi.fn(),
    getPhaseFaults: vi.fn(),
  },
  zeusRunsApi: { getRun: vi.fn(), getRunStats: vi.fn() },
  rulesApi: { listRules: vi.fn() },
  workflowsApi: { listWorkflows: vi.fn() },
}));
import { experimentsApi, phasesApi, rulesApi, workflowsApi, zeusRunsApi } from "@/lib/api";

const EXPERIMENT: Experiment = {
  id: "exp-1",
  name: "checkout-p99-isolation",
  description: "Isolate which downstream dominates checkout tail latency.",
  hypothesis: "productcatalog hang drives >60% of checkout p99.",
  status: "running",
  targeted_services: ["productcatalog", "cartservice"],
  created_by: "operator",
  created_at: "2026-06-01T00:00:00Z",
  started_at: "2026-06-01T00:00:00Z",
  phases: [
    {
      id: "ph-baseline",
      name: "baseline",
      position: 0,
      status: "completed",
      started_at: "2026-06-01T00:00:00Z",
      completed_at: "2026-06-01T00:05:00Z",
      workflows: [{ workflow_id: "wf-checkout", vus: 25, duration_sec: 300, zeus_run_id: "run-b" }],
      frozen_services: [],
      rule_ids: [],
    },
    {
      id: "ph-iso",
      name: "isolation-productcatalog",
      position: 1,
      status: "running",
      started_at: "2026-06-01T00:06:00Z",
      workflows: [{ workflow_id: "wf-checkout", vus: 25, duration_sec: 300, zeus_run_id: "run-i" }],
      frozen_services: [{ service: "cartservice", mode: "replay" }],
      rule_ids: ["rule-1"],
    },
  ],
};

function wrap(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{ui}</QueryClientProvider>;
}

describe("ExperimentDetail", () => {
  beforeEach(() => {
    env.isMock = false;
    engine.recorded.clear();
    vi.clearAllMocks();
    vi.mocked(experimentsApi.getExperiment).mockResolvedValue(EXPERIMENT);
    vi.mocked(experimentsApi.getExperimentResults).mockResolvedValue({
      experiment_id: "exp-1",
      available: true,
      phase_count: 2,
      completed_phase_count: 1,
      total_request_count: 43_400,
      total_error_count: 91,
      overall_error_rate: 0.0021,
      worst_p99_us: 61_200,
      worst_p99_phase_id: "ph-baseline",
      best_p99_us: 61_200,
      best_p99_phase_id: "ph-baseline",
      computed_at: "2026-06-01T00:05:00Z",
    });
    vi.mocked(experimentsApi.getPhaseResults).mockResolvedValue({
      workflow_results: [],
      service_latency: [],
      service_cache: [],
    });
    vi.mocked(rulesApi.listRules).mockResolvedValue([
      {
        id: "rule-1",
        name: "hang-catalog",
        service: "productcatalog",
        enabled: true,
        priority: 1,
        mode: "inline",
        action: { type: "fault_spec", fault_spec_id: "spec-1" },
        created_at: "2026-06-01T00:00:00Z",
        updated_at: "2026-06-01T00:00:00Z",
      },
    ]);
    vi.mocked(workflowsApi.listWorkflows).mockResolvedValue([
      {
        id: "wf-checkout",
        name: "checkout-burst",
        version: "v2",
        targets: ["productcatalog"],
        estRpsPerVu: 4,
        updatedAt: "2026-06-01T00:00:00Z",
        requestNodeCount: 3,
      },
    ]);
    vi.mocked(zeusRunsApi.getRun).mockResolvedValue({ id: "run-i", status: "running" });
    vi.mocked(zeusRunsApi.getRunStats).mockResolvedValue(undefined);
    vi.mocked(phasesApi.pausePhase).mockResolvedValue(undefined);
  });

  it("renders the header, rollup stat cards and the Phases tab with live rows wired to the flat phase actions", async () => {
    render(
      wrap(
        <ExperimentDetail
          experimentId="exp-1"
          onDeleted={() => {}}
          now={Date.parse("2026-06-01T00:08:00Z")}
        />,
      ),
    );
    expect(
      await screen.findByRole("heading", { level: 2, name: "checkout-p99-isolation" }),
    ).toBeTruthy();
    expect(screen.getByText("Running")).toBeTruthy();
    expect(await screen.findByText("43.4k")).toBeTruthy();
    expect(screen.getByText("0.21%")).toBeTruthy();
    expect(screen.getByText("61ms")).toBeTruthy();
    expect(screen.getByText(/baseline · 1 phase measured/)).toBeTruthy();
    expect(experimentsApi.getExperiment).toHaveBeenCalledWith("exp-1");

    // Radix tabs activate on mousedown, not click.
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Phases" }), { button: 0 });
    const iso = await screen.findByRole("listitem", { name: "Phase isolation-productcatalog" });
    expect(await within(iso).findByText("checkout-burst")).toBeTruthy();
    expect(within(iso).getByText("hang-catalog")).toBeTruthy();
    fireEvent.click(within(iso).getByRole("button", { name: "Pause" }));
    await vi.waitFor(() => expect(phasesApi.pausePhase).toHaveBeenCalledWith("ph-iso"));
  });

  it("says just now, never 0s ago, for a run that has only just started", async () => {
    const justNow = new Date().toISOString();
    vi.mocked(experimentsApi.getExperiment).mockResolvedValue({
      ...EXPERIMENT,
      started_at: justNow,
    });
    vi.mocked(experimentsApi.getExperimentResults).mockResolvedValue({
      ...(await experimentsApi.getExperimentResults("exp-1")),
      computed_at: justNow,
    });
    render(wrap(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />));
    expect(await screen.findByText(byTextContent(/started just now/))).toBeTruthy();
    const computed = await screen.findByText("Computed");
    expect(computed.nextElementSibling?.textContent).toBe("just now");
    expect(screen.queryByText(/\b0s ago/)).toBeNull();
  });

  it("dates a run that has not started from its creation, label and time alike", async () => {
    const created = new Date().toISOString();
    vi.mocked(experimentsApi.getExperiment).mockResolvedValue({
      ...EXPERIMENT,
      status: "planned",
      created_at: created,
      started_at: "",
    });
    render(wrap(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />));
    expect(await screen.findByText(byTextContent(/created just now/))).toBeTruthy();
    expect(screen.queryByText(byTextContent(/started /))).toBeNull();
    expect(screen.queryByText(byTextContent(/created —/))).toBeNull();
  });

  describe("the Requests card's source", () => {
    const renderDetail = async () => {
      render(wrap(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />));
      expect(await screen.findByText("43.4k")).toBeTruthy();
    };

    it("says harvested so far in operator builds", async () => {
      engine.recorded.add("ph-baseline");
      await renderDetail();
      expect(screen.getByText("harvested so far")).toBeTruthy();
      expect(screen.queryByText(/recorded so far|synthetic so far/)).toBeNull();
    });

    it("says recorded so far in the mock build when every completed phase is recorded", async () => {
      env.isMock = true;
      engine.recorded.add("ph-baseline");
      await renderDetail();
      expect(screen.getByText("recorded so far")).toBeTruthy();
      expect(screen.queryByText(/harvested so far|synthetic so far/)).toBeNull();
    });

    it("says synthetic so far in the mock build for generated results", async () => {
      env.isMock = true;
      await renderDetail();
      expect(screen.getByText("synthetic so far")).toBeTruthy();
      expect(screen.queryByText(/harvested so far|recorded so far/)).toBeNull();
    });

    it("says synthetic so far when only some completed phases are recorded", async () => {
      env.isMock = true;
      engine.recorded.add("ph-baseline");
      vi.mocked(experimentsApi.getExperiment).mockResolvedValue({
        ...EXPERIMENT,
        phases: EXPERIMENT.phases.map((p) => ({
          ...p,
          status: "completed",
          completed_at: "2026-06-01T00:11:00Z",
        })),
      });
      await renderDetail();
      expect(screen.getByText("synthetic so far")).toBeTruthy();
    });
  });

  it("fetches the rollup again when the last phase ends, and shows the full totals", async () => {
    const phase = (id: string, name: string, status: "completed" | "running") => ({
      id,
      name,
      position: 0,
      status,
      workflows: [{ workflow_id: "wf-browse", vus: 10, duration_sec: 120 }],
      frozen_services: [],
      rule_ids: [],
    });
    const state = { done: false };
    vi.mocked(experimentsApi.getExperiment).mockImplementation(async () => ({
      ...EXPERIMENT,
      status: state.done ? "completed" : "running",
      phases: [
        { ...phase("ph-1", "plain", "completed"), position: 0 },
        { ...phase("ph-2", "catalog-latency-50ms", "completed"), position: 1 },
        { ...phase("ph-3", "plain-end", state.done ? "completed" : "running"), position: 2 },
      ],
    }));
    vi.mocked(experimentsApi.getExperimentResults).mockImplementation(async () => ({
      experiment_id: "exp-1",
      available: true,
      phase_count: 3,
      completed_phase_count: state.done ? 3 : 2,
      total_request_count: state.done ? 817 + 859 + 819 : 817 + 859,
      total_error_count: 0,
      overall_error_rate: 0,
      worst_p99_us: 366_300,
      worst_p99_phase_id: "ph-2",
      best_p99_us: state.done ? 14_600 : 39_500,
      best_p99_phase_id: state.done ? "ph-3" : "ph-1",
      computed_at: "2026-06-01T00:05:00Z",
    }));

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("1.7k")).toBeTruthy();
    expect(screen.getByText(/2 phases measured/)).toBeTruthy();
    const calls = vi.mocked(experimentsApi.getExperimentResults).mock.calls.length;

    // The experiment's own poll sees it finish with all three phases terminal.
    state.done = true;
    await qc.invalidateQueries({ queryKey: ["experiment", "exp-1"] });

    expect(await screen.findByText("2.5k")).toBeTruthy();
    expect(vi.mocked(experimentsApi.getExperimentResults).mock.calls.length).toBeGreaterThan(calls);
    expect(screen.getByText(/3 phases measured/)).toBeTruthy();
    expect(screen.getByText(/· plain-end$/)).toBeTruthy();
    expect(screen.queryByText("1.7k")).toBeNull();
  });
});
