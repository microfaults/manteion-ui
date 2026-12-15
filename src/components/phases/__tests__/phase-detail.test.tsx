import { PhaseDetail } from "@/components/phases/phase-detail";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { pickOption } from "@/test-utils/select";
import { byTextContent } from "@/test-utils/text";
import type { Experiment, PhaseDetail as PhaseDetailDto } from "@/types/api";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ isMock: false }));
vi.mock("@/lib/env", () => ({
  get IS_MOCK() {
    return env.isMock;
  },
}));

// The mock engine's provenance: which phases it drove and which replay recorded figures.
const engine = vi.hoisted(() => ({ driven: new Set<string>(), recorded: new Set<string>() }));
vi.mock("@/lib/api/mock-experiments", () => ({
  MOCK_PHASE_STEP_MS: 8000,
  isEngineDrivenPhase: (id: string) => engine.driven.has(id),
  isRecordedPhase: (id: string) => engine.recorded.has(id),
}));

vi.mock("@/lib/api", () => ({
  phasesApi: {
    getPhaseDetail: vi.fn(),
    getPhaseFaults: vi.fn(),
    pausePhase: vi.fn(),
    resumePhase: vi.fn(),
    stopPhase: vi.fn(),
  },
  experimentsApi: { getExperiment: vi.fn(), getPhaseResults: vi.fn(), startPhase: vi.fn() },
  zeusRunsApi: { getRun: vi.fn(), getRunStats: vi.fn() },
  rulesApi: { listRules: vi.fn() },
  workflowsApi: { listWorkflows: vi.fn() },
}));
import { experimentsApi, phasesApi, rulesApi, workflowsApi, zeusRunsApi } from "@/lib/api";

const NOW = Date.parse("2026-06-01T00:10:00Z");
const RUN_ID = "run-c41e07abcd";
const DETAIL: PhaseDetailDto = {
  id: "ph-iso",
  experiment_id: "exp-1",
  experiment_name: "checkout-p99-isolation",
  name: "isolation-productcatalog",
  position: 1,
  status: "running",
  frozen_services: [{ service: "cartservice", mode: "replay", key_strategy: "canonical_v2" }],
  persist_cache: false,
  started_at: "2026-06-01T00:06:36Z",
  workflows: [{ workflow_id: "wf-checkout", vus: 25, duration_sec: 300, zeus_run_id: RUN_ID }],
  workflow_results: [],
  total_request_count: 0,
  total_error_count: 0,
  overall_error_rate: 0,
};
const EXPERIMENT: Experiment = {
  id: "exp-1",
  name: "checkout-p99-isolation",
  status: "running",
  targeted_services: [],
  created_at: "2026-06-01T00:00:00Z",
  phases: [
    {
      id: "ph-base",
      name: "baseline",
      position: 0,
      status: "completed",
      workflows: [],
      frozen_services: [],
      rule_ids: [],
    },
    {
      id: "ph-iso",
      name: "isolation-productcatalog",
      position: 1,
      status: "running",
      workflows: [],
      frozen_services: [],
      rule_ids: ["rule-1"],
    },
    {
      id: "ph-comb",
      name: "combined",
      position: 2,
      status: "pending",
      workflows: [],
      frozen_services: [],
      rule_ids: [],
    },
  ],
};

describe("PhaseDetail", () => {
  beforeEach(() => {
    env.isMock = false;
    engine.driven.clear();
    engine.recorded.clear();
    vi.clearAllMocks();
    vi.mocked(phasesApi.getPhaseDetail).mockResolvedValue(DETAIL);
    vi.mocked(phasesApi.getPhaseFaults).mockResolvedValue({
      frozen_services: DETAIL.frozen_services,
      phase_rules: [{ phase_id: "ph-iso", rule_id: "rule-1", position: 0 }],
      fault_events: [
        {
          id: "fe-1",
          source: "rule",
          service: "productcatalog",
          kind: "inline:hang",
          started_at: "2026-06-01T00:06:40Z",
        },
        {
          id: "fe-2",
          source: "cachebox",
          service: "cartservice",
          kind: "cachebox:replay",
          started_at: "2026-06-01T00:06:40Z",
        },
      ],
    });
    vi.mocked(phasesApi.stopPhase).mockResolvedValue(undefined);
    vi.mocked(experimentsApi.getExperiment).mockResolvedValue(EXPERIMENT);
    vi.mocked(experimentsApi.getPhaseResults).mockResolvedValue({
      workflow_results: [],
      service_latency: [],
      service_cache: [],
    });
    vi.mocked(zeusRunsApi.getRun).mockResolvedValue({
      id: RUN_ID,
      status: "running",
      started_at: "2026-06-01T00:06:37Z",
      k6_job_name: "k6-run-c41e07",
    });
    vi.mocked(zeusRunsApi.getRunStats).mockResolvedValue(undefined);
    vi.mocked(rulesApi.listRules).mockResolvedValue([
      {
        id: "rule-1",
        name: "hang-productcatalogservice",
        service: "productcatalog",
        enabled: true,
        priority: 1,
        mode: "inline",
        action: { type: "fault_spec", fault_spec_id: "spec-hang" },
        created_at: "2026-06-01T00:00:00Z",
        updated_at: "2026-06-01T00:00:00Z",
      },
    ]);
    vi.mocked(workflowsApi.listWorkflows).mockResolvedValue([
      {
        id: "wf-checkout",
        name: "checkout-burst",
        version: "v2",
        targets: [],
        estRpsPerVu: 4,
        updatedAt: "2026-06-01T00:00:00Z",
        requestNodeCount: 3,
      },
    ]);
  });

  it("renders a running phase: position in its experiment, time-based progress, live workflow row, faults in effect, run timeline, results placeholder, and stop with a status", async () => {
    renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
    expect(
      await screen.findByRole("heading", { level: 2, name: "isolation-productcatalog" }),
    ).toBeTruthy();
    expect(await screen.findByText(/phase 2 of 3 in/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "checkout-p99-isolation" }).getAttribute("href")).toBe(
      "/experiments/exp-1",
    );
    expect(screen.getByText(byTextContent(/3 min 24 s \/ 5 min · 68% · time-based/))).toBeTruthy();
    expect((screen.getByRole("progressbar") as HTMLProgressElement).value).toBe(68);

    const workflows = screen.getByRole("region", { name: "Workflows" });
    expect(await within(workflows).findByText("checkout-burst")).toBeTruthy();
    expect(within(workflows).getByText("run-c41e07…")).toBeTruthy();
    expect(await within(workflows).findByText("running")).toBeTruthy();
    expect(screen.getByText("1 run")).toBeTruthy();

    const faults = screen.getByRole("region", { name: "Faults in effect" });
    expect(await within(faults).findByText("hang-productcatalogservice")).toBeTruthy();
    expect(within(faults).getByText("enabled")).toBeTruthy();
    expect(within(faults).getByText(/· replay · canonical_v2/)).toBeTruthy();
    expect(within(faults).getByText(/cachebox:replay/)).toBeTruthy();

    const timeline = screen.getByRole("region", { name: "Run timeline" });
    expect(await within(timeline).findByText("starting → running")).toBeTruthy();
    expect(within(timeline).getByText(/k6 job k6-run-c41e07/)).toBeTruthy();

    expect(
      within(screen.getByRole("region", { name: "Results" })).getByText(
        /appear here when the phase finishes/,
      ),
    ).toBeTruthy();
    expect(experimentsApi.getPhaseResults).not.toHaveBeenCalled();

    await pickOption(userEvent.setup(), screen.getByLabelText("Stop status"), "failed");
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    await waitFor(() => expect(phasesApi.stopPhase).toHaveBeenCalledWith("ph-iso", "failed"));
  });

  it("renders a completed run-only phase from zeus run stats with the fallback caption", async () => {
    vi.mocked(phasesApi.getPhaseDetail).mockResolvedValue({
      ...DETAIL,
      status: "completed",
      completed_at: "2026-06-01T00:11:36Z",
    });
    vi.mocked(zeusRunsApi.getRun).mockResolvedValue({
      id: RUN_ID,
      status: "completed",
      started_at: "2026-06-01T00:06:37Z",
      ended_at: "2026-06-01T00:11:36Z",
    });
    vi.mocked(zeusRunsApi.getRunStats).mockResolvedValue({
      run_id: RUN_ID,
      status: "completed",
      duration_ms: 300_000,
      iterations: 100,
      requests_sent: 3_000,
      requests_ok: 2_970,
      requests_dropped: 30,
      latency_p50_us: 9_000,
      latency_p95_us: 20_000,
      latency_p99_us: 24_800,
    });
    renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
    expect(await screen.findByText("3,000")).toBeTruthy();
    expect(screen.getByText("zeus run stats · ns→µs")).toBeTruthy();
    const results = screen.getByRole("region", { name: "Results" });
    expect(await within(results).findByText(/via zeus run stats/)).toBeTruthy();
    expect(within(results).getByText("9.0 ms · 20.0 ms")).toBeTruthy();
    expect(within(results).getByText("1.0%")).toBeTruthy();
    // The Errors tile uses the same one-decimal format.
    expect(screen.getAllByText("1.0%")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
    const timeline = screen.getByRole("region", { name: "Run timeline" });
    expect(await within(timeline).findByText("running → completed")).toBeTruthy();
  });

  it("tags the timing line as accelerated only for a phase the mock engine drives", async () => {
    engine.driven.add("ph-iso");
    const { unmount } = renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
    const timing = await screen.findByText(byTextContent(/3 min 24 s \/ 5 min · 68% · time-based/));
    expect(within(timing).queryByText("accelerated")).toBeNull();
    unmount();

    env.isMock = true;
    engine.driven.clear();
    const fixture = renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
    const fixtureTiming = await screen.findByText(
      byTextContent(/3 min 24 s \/ 5 min · 68% · time-based/),
    );
    expect(within(fixtureTiming).queryByText("accelerated")).toBeNull();
    fixture.unmount();

    engine.driven.add("ph-iso");
    renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
    // An engine-driven phase ends after the 8 s step: measured against it, never past it.
    const mockTiming = await screen.findByText(byTextContent(/^8 s \/ 8 s · 100% · time-based/));
    const tag = within(mockTiming).getByText("accelerated");
    expect(tag.getAttribute("title")).toBe("Phases advance every 8 seconds in this simulation");
  });

  describe("where a completed phase's results came from", () => {
    // The plain phase of the sample as recorded: p50 7.0, p95 10.5, p99 39.5 ms.
    beforeEach(() => {
      vi.mocked(phasesApi.getPhaseDetail).mockResolvedValue({
        ...DETAIL,
        status: "completed",
        completed_at: "2026-06-01T00:11:36Z",
      });
      vi.mocked(zeusRunsApi.getRun).mockResolvedValue({
        id: RUN_ID,
        status: "completed",
        started_at: "2026-06-01T00:06:37Z",
        ended_at: "2026-06-01T00:11:36Z",
      });
      vi.mocked(experimentsApi.getPhaseResults).mockResolvedValue({
        workflow_results: [
          {
            phase_id: "ph-iso",
            workflow_id: "wf-checkout",
            request_count: 817,
            error_count: 0,
            error_rate: 0,
            throughput_rps: 817 / 120,
            latency_p50_us: 7_000,
            latency_p95_us: 10_500,
            latency_p99_us: 39_500,
          },
        ],
        service_latency: [],
        service_cache: [],
      });
    });
    const results = () => screen.getByRole("region", { name: "Results" });

    it("says harvested in operator builds, with one decimal and a spaced unit", async () => {
      engine.recorded.add("ph-iso");
      renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
      expect(await screen.findByText("817")).toBeTruthy();
      expect(screen.getAllByText("harvested")).toHaveLength(2);
      expect(screen.queryByText("recorded")).toBeNull();
      expect(screen.queryByText("synthetic")).toBeNull();
      // The p99 tile (value and unit apart) and the results grid.
      expect(screen.getByText("39.5")).toBeTruthy();
      expect(within(results()).getByText("39.5 ms")).toBeTruthy();
      expect(within(results()).getByText("7.0 ms · 10.5 ms")).toBeTruthy();
    });

    it("says synthetic for generated results in the mock build", async () => {
      env.isMock = true;
      renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
      expect(await screen.findByText("817")).toBeTruthy();
      // Two stat-card footers and the results grid's tag.
      expect(screen.getAllByText("synthetic")).toHaveLength(3);
      expect(screen.queryByText("harvested")).toBeNull();
      expect(screen.queryByText("recorded")).toBeNull();
      expect(within(results()).getByText("39.5 ms")).toBeTruthy();
    });

    it("says recorded and keeps one decimal for replayed recorded results", async () => {
      env.isMock = true;
      engine.recorded.add("ph-iso");
      renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
      expect(await screen.findByText("817")).toBeTruthy();
      expect(screen.getAllByText("recorded")).toHaveLength(3);
      expect(screen.queryByText("harvested")).toBeNull();
      expect(screen.queryByText("synthetic")).toBeNull();
      expect(screen.getByText("39.5")).toBeTruthy();
      expect(within(results()).getByText("39.5 ms")).toBeTruthy();
      expect(within(results()).getByText("7.0 ms · 10.5 ms")).toBeTruthy();
    });
  });

  it("keeps the name clear of the actions on a phone: the name keeps 14rem and the actions wrap", async () => {
    renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
    const name = await screen.findByRole("heading", {
      level: 2,
      name: "isolation-productcatalog",
    });
    const block = name.parentElement?.parentElement as HTMLElement;
    expect(block.className).toContain("flex-[1_1_14rem]");
    expect(name.className).toContain("[overflow-wrap:anywhere]");
    const actions = screen.getByRole("button", { name: "Pause" }).parentElement as HTMLElement;
    expect(actions.getAttribute("data-part")).toBe("phase-actions");
    expect(actions.className).toContain("flex-wrap");
  });

  it("reads the workflow's rate in journeys/s, with sentence-case headers", async () => {
    vi.mocked(phasesApi.getPhaseDetail).mockResolvedValue({
      ...DETAIL,
      workflows: DETAIL.workflows.map((w) => ({ ...w, rate_rps: 3 })),
    });
    renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
    const workflows = await screen.findByRole("region", { name: "Workflows" });
    expect(await within(workflows).findByText("3 journeys/s")).toBeTruthy();
    expect(within(workflows).getByRole("columnheader", { name: "Rate" })).toBeTruthy();
    expect(within(workflows).getByRole("columnheader", { name: "Zeus run" }).className).toContain(
      "max-nav:hidden",
    );
    expect(workflows.textContent).not.toMatch(/\brps\b/);
  });

  describe("polling while the phase runs", () => {
    afterEach(() => {
      vi.useRealTimers();
    });
    const calls = () => vi.mocked(phasesApi.getPhaseDetail).mock.calls.length;

    it("polls every second in the mock build, whose phases last 8 s", async () => {
      env.isMock = true;
      vi.useFakeTimers({ shouldAdvanceTime: true });
      renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
      await screen.findByRole("heading", { level: 2, name: "isolation-productcatalog" });
      const before = calls();
      await vi.advanceTimersByTimeAsync(1_100);
      expect(calls()).toBeGreaterThan(before);
    });

    it("keeps polling every 5 s in operator builds", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
      await screen.findByRole("heading", { level: 2, name: "isolation-productcatalog" });
      const before = calls();
      await vi.advanceTimersByTimeAsync(4_000);
      expect(calls()).toBe(before);
      await vi.advanceTimersByTimeAsync(1_500);
      expect(calls()).toBeGreaterThan(before);
    });
  });

  it("shows a skeleton while the phase loads, never Loading phase…", async () => {
    vi.mocked(phasesApi.getPhaseDetail).mockImplementation(() => new Promise(() => {}));
    renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
    expect(await screen.findByLabelText("Loading phase")).toBeTruthy();
    expect(screen.queryByText(/Loading phase…/)).toBeNull();
  });

  it("shows a skeleton, never Loading results…, while results load", async () => {
    vi.mocked(phasesApi.getPhaseDetail).mockResolvedValue({
      ...DETAIL,
      status: "completed",
      completed_at: "2026-06-01T00:11:36Z",
    });
    vi.mocked(experimentsApi.getPhaseResults).mockImplementation(() => new Promise(() => {}));
    renderWithRouter(<PhaseDetail phaseId="ph-iso" now={NOW} />);
    const results = await screen.findByRole("region", { name: "Results" });
    await waitFor(() => expect(results.querySelector("[aria-busy='true']")).toBeTruthy());
    expect(within(results).queryByText(/Loading/)).toBeNull();
  });
});
