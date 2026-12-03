import { ExperimentDetail } from "@/components/experiments/experiment-detail";
import {
  SAMPLE_EXPERIMENT_ID,
  SAMPLE_RECORDED_RESULTS,
  mockExperiments,
} from "@/lib/api/mock-fixtures";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { byTextContent } from "@/test-utils/text";
import type { Experiment, PhaseResults } from "@/types/api";
import { QueryClient } from "@tanstack/react-query";
import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ isMock: false }));
vi.mock("@/lib/env", () => ({
  get IS_MOCK() {
    return env.isMock;
  },
}));

// The mock engine's provenance: which phases replayed the recorded figures.
const engine = vi.hoisted(() => ({ recorded: new Set<string>() }));
vi.mock("@/lib/api/mock-experiments", () => ({
  MOCK_PHASE_STEP_MS: 8000,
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
  faultsApi: { getFaultSpec: vi.fn() },
}));
import {
  experimentsApi,
  faultsApi,
  phasesApi,
  rulesApi,
  workflowsApi,
  zeusRunsApi,
} from "@/lib/api";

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

/** The stat tile labelled `label`. */
function tile(label: string): HTMLElement {
  return screen.getAllByText(label)[0]?.closest(".rounded-lg") as HTMLElement;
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
    renderWithRouter(
      <ExperimentDetail
        experimentId="exp-1"
        onDeleted={() => {}}
        now={Date.parse("2026-06-01T00:08:00Z")}
      />,
    );
    expect(
      await screen.findByRole("heading", { level: 2, name: "checkout-p99-isolation" }),
    ).toBeTruthy();
    // The id is the page's h1; the status sits beside it in the header.
    expect(
      screen.getByRole("heading", { level: 1, name: "exp-1" }).closest("header")?.textContent,
    ).toContain("Running");
    expect(await screen.findByText("43,400")).toBeTruthy();
    expect(screen.getByText("0.21%")).toBeTruthy();
    const worst = tile("Worst p99");
    expect(worst.textContent).toContain("61.2ms");
    expect(worst.textContent).toContain("baseline");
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
    renderWithRouter(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />);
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
    renderWithRouter(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />);
    expect(await screen.findByText(byTextContent(/created just now/))).toBeTruthy();
    expect(screen.queryByText(byTextContent(/started /))).toBeNull();
    expect(screen.queryByText(byTextContent(/created —/))).toBeNull();
  });

  describe("the Requests card's source", () => {
    const renderDetail = async () => {
      renderWithRouter(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />);
      expect(await screen.findByText("43,400")).toBeTruthy();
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
    renderWithRouter(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />, "/", qc);
    expect(await screen.findByText("1,676")).toBeTruthy();
    const calls = vi.mocked(experimentsApi.getExperimentResults).mock.calls.length;

    // The experiment's own poll sees it finish with all three phases terminal.
    state.done = true;
    await qc.invalidateQueries({ queryKey: ["experiment", "exp-1"] });

    expect(await screen.findByText("2,495")).toBeTruthy();
    expect(vi.mocked(experimentsApi.getExperimentResults).mock.calls.length).toBeGreaterThan(calls);
    expect(screen.getByText(byTextContent(/^14\.6 ms · plain-end$/))).toBeTruthy();
    expect(screen.getByText(byTextContent(/^0 of 2,495$/))).toBeTruthy();
    expect(screen.queryByText("1,676")).toBeNull();
  });

  describe("the Observability tab", () => {
    const template = mockExperiments.find((e) => e.id === SAMPLE_EXPERIMENT_ID) as Experiment;
    const SAMPLE: Experiment = {
      ...template,
      status: "completed",
      started_at: "2026-06-01T00:00:00Z",
      completed_at: "2026-06-01T00:06:00Z",
      phases: template.phases.map((p) => ({
        ...p,
        status: "completed",
        started_at: "2026-06-01T00:00:00Z",
        completed_at: "2026-06-01T00:02:00Z",
      })),
    };
    const PENDING: Experiment = {
      ...template,
      phases: template.phases.map((p) => ({ ...p, status: "pending" })),
    };

    // The phase's stored results, built from the recorded figures as the
    // mock engine stores them.
    const recordedResults = (phaseId: string): PhaseResults => {
      const phase = SAMPLE.phases.find((p) => p.id === phaseId);
      const rec = SAMPLE_RECORDED_RESULTS[phase?.name ?? ""];
      const w = phase?.workflows[0];
      if (!phase || !rec || !w) throw new Error(`no recording for ${phaseId}`);
      return {
        workflow_results: [
          {
            phase_id: phaseId,
            workflow_id: w.workflow_id,
            request_count: rec.request_count,
            error_count: 0,
            error_rate: rec.error_rate,
            throughput_rps: rec.request_count / (w.duration_sec ?? 120),
            latency_p50_us: Math.round(rec.p50_ms * 1000),
            latency_p95_us: Math.round(rec.p95_ms * 1000),
            latency_p99_us: Math.round(rec.p99_ms * 1000),
            computed_at: "2026-06-01T00:02:00Z",
          },
        ],
        service_latency: [],
        service_cache: [],
      };
    };

    const openTab = async (exp: Experiment) => {
      vi.mocked(experimentsApi.getExperiment).mockResolvedValue(exp);
      vi.mocked(experimentsApi.getPhaseResults).mockImplementation(async (_e, id) =>
        recordedResults(id),
      );
      renderWithRouter(<ExperimentDetail experimentId={exp.id} onDeleted={() => {}} />);
      await screen.findByRole("heading", { level: 2, name: exp.name });
      fireEvent.mouseDown(screen.getByRole("tab", { name: "Observability" }), { button: 0 });
    };

    const tableOf = async (title: string) => {
      const heading = await screen.findByRole("heading", { level: 3, name: title });
      const card = heading.closest("section > div") as HTMLElement;
      fireEvent.click(within(card).getByRole("button", { name: "View as table" }));
      return within(within(card).getByRole("region", { name: `${title}, data` })).getByRole(
        "table",
      );
    };

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it("draws the sample's recorded figures per phase in the mock build, never a Grafana panel", async () => {
      env.isMock = true;
      vi.stubEnv("VITE_GRAFANA_URL", "http://grafana.test");
      for (const p of SAMPLE.phases) engine.recorded.add(p.id);
      await openTab(SAMPLE);
      expect(
        await screen.findByRole("img", { name: "Latency: p95, p50, 0s to 360s" }),
      ).toBeTruthy();
      expect(screen.getByRole("heading", { level: 3, name: "Request rate" })).toBeTruthy();
      expect(screen.getByRole("heading", { level: 3, name: "Error rate" })).toBeTruthy();
      expect(screen.getByText("ms · per phase · recorded on 2026-08-25")).toBeTruthy();

      const latency = await tableOf("Latency");
      for (const v of ["10.5", "364.9", "8.4", "7.0", "76.0", "5.8"]) {
        expect(within(latency).getByText(v)).toBeTruthy();
      }
      expect(within(latency).queryByText("365")).toBeNull();
      const rate = await tableOf("Request rate");
      expect(within(rate).getAllByText("6.8")).toHaveLength(2);
      expect(within(rate).getByText("7.2")).toBeTruthy();
      const errors = await tableOf("Error rate");
      expect(within(errors).getAllByText("0.00")).toHaveLength(3);
      expect(within(errors).getByRole("columnheader", { name: "errors (%)" })).toBeTruthy();

      expect(screen.queryByText("Simulated")).toBeNull();
      expect(screen.queryByText(/No panel configured/)).toBeNull();
      expect(document.body.textContent).not.toMatch(/grafana/i);
    });

    it("labels generated or mixed phases as simulated, never recorded", async () => {
      env.isMock = true;
      await openTab(SAMPLE);
      await screen.findByRole("img", { name: /^Latency/ });
      expect(screen.getAllByText("Simulated")).toHaveLength(3);
      expect(screen.queryByText(/recorded on/)).toBeNull();
    });

    it("labels a mix of recorded and generated phases as simulated", async () => {
      env.isMock = true;
      engine.recorded.add(SAMPLE.phases[0]?.id ?? "");
      engine.recorded.add(SAMPLE.phases[1]?.id ?? "");
      await openTab(SAMPLE);
      await screen.findByRole("img", { name: /^Latency/ });
      expect(screen.getAllByText("Simulated")).toHaveLength(3);
      expect(screen.queryByText(/recorded on/)).toBeNull();
    });

    it("says no phase has finished yet before the first one ends", async () => {
      env.isMock = true;
      await openTab(PENDING);
      expect(await screen.findByText("No completed phases yet")).toBeTruthy();
      expect(screen.getByText("Charts appear as each phase finishes.")).toBeTruthy();
      expect(screen.queryByRole("img", { name: /^Latency/ })).toBeNull();
    });

    it("keeps Grafana panels in operator builds with VITE_GRAFANA_URL", async () => {
      vi.stubEnv("VITE_GRAFANA_URL", "http://grafana.test");
      await openTab(SAMPLE);
      for (const title of ["Requests / sec", "p99 latency", "Error rate", "Cache-box hit rate"]) {
        const link = await screen.findByRole("link", { name: `Open "${title}" in Grafana` });
        expect(link.getAttribute("href")).toMatch(/^http:\/\/grafana\.test\/d\//);
      }
      expect(screen.queryByRole("img", { name: /^Latency/ })).toBeNull();
    });

    it("draws the charts in operator builds without Grafana", async () => {
      vi.stubEnv("VITE_GRAFANA_URL", "");
      await openTab(SAMPLE);
      expect(await screen.findByRole("img", { name: /^Latency/ })).toBeTruthy();
      expect(screen.getByText("ms · per phase")).toBeTruthy();
      expect(screen.queryByText("Simulated")).toBeNull();
      expect(document.body.textContent).not.toMatch(/grafana/i);
    });

    it("marks the one measured phase of a run that has finished only its first", async () => {
      env.isMock = true;
      const oneDone: Experiment = {
        ...SAMPLE,
        status: "running",
        phases: SAMPLE.phases.map((p, i) => (i === 0 ? p : { ...p, status: "pending" })),
      };
      const { container } = await (async () => {
        await openTab(oneDone);
        return { container: document.body };
      })();
      await screen.findByRole("img", { name: /^Latency/ });
      const latency = screen.getByRole("img", { name: /^Latency/ });
      expect(latency.querySelectorAll("[data-part='sample']")).toHaveLength(2);
      expect(container.querySelectorAll("[data-part='sample']")).toHaveLength(4);
      expect(screen.getAllByText("Simulated")).toHaveLength(3);
    });

    it("shows the charts loading, not 'No completed phases yet', while results load", async () => {
      env.isMock = true;
      vi.mocked(experimentsApi.getExperiment).mockResolvedValue(SAMPLE);
      vi.mocked(experimentsApi.getPhaseResults).mockImplementation(() => new Promise(() => {}));
      renderWithRouter(<ExperimentDetail experimentId={SAMPLE.id} onDeleted={() => {}} />);
      await screen.findByRole("heading", { level: 2, name: SAMPLE.name });
      fireEvent.mouseDown(screen.getByRole("tab", { name: "Observability" }), { button: 0 });
      const section = await screen.findByRole("region", { name: "Observability" });
      expect(section.getAttribute("aria-busy")).toBe("true");
      expect(within(section).getByRole("heading", { level: 3, name: "Latency" })).toBeTruthy();
      expect(screen.queryByText("No completed phases yet")).toBeNull();
    });

    it("says the results could not load when every fetch fails", async () => {
      vi.stubEnv("VITE_GRAFANA_URL", "");
      vi.mocked(experimentsApi.getExperiment).mockResolvedValue(SAMPLE);
      vi.mocked(experimentsApi.getPhaseResults).mockRejectedValue(new Error("network down"));
      renderWithRouter(<ExperimentDetail experimentId={SAMPLE.id} onDeleted={() => {}} />);
      await screen.findByRole("heading", { level: 2, name: SAMPLE.name });
      fireEvent.mouseDown(screen.getByRole("tab", { name: "Observability" }), { button: 0 });
      const section = await screen.findByRole("region", { name: "Observability" });
      expect(await within(section).findByText("Couldn't load phase results")).toBeTruthy();
      expect(within(section).getByRole("alert")).toBeTruthy();
      expect(screen.queryByText("No completed phases yet")).toBeNull();
    });

    it("draws the other phases and says which failed when one fetch fails", async () => {
      vi.stubEnv("VITE_GRAFANA_URL", "");
      const failing = SAMPLE.phases[1]?.id;
      vi.mocked(experimentsApi.getExperiment).mockResolvedValue(SAMPLE);
      vi.mocked(experimentsApi.getPhaseResults).mockImplementation(async (_e, id) => {
        if (id === failing) throw new Error("network down");
        return recordedResults(id);
      });
      renderWithRouter(<ExperimentDetail experimentId={SAMPLE.id} onDeleted={() => {}} />);
      await screen.findByRole("heading", { level: 2, name: SAMPLE.name });
      fireEvent.mouseDown(screen.getByRole("tab", { name: "Observability" }), { button: 0 });
      const section = await screen.findByRole("region", { name: "Observability" });
      const alert = await within(section).findByRole("alert");
      expect(alert.textContent).toBe(
        "Couldn't load results for 1 phase; the charts show the others.",
      );
      const latency = within(section).getByRole("img", { name: /^Latency/ });
      expect(latency.querySelectorAll("[data-part='sample']")).toHaveLength(4);
    });

    it("says no phase was measured when finished phases have no results", async () => {
      vi.stubEnv("VITE_GRAFANA_URL", "");
      vi.mocked(experimentsApi.getExperiment).mockResolvedValue(SAMPLE);
      vi.mocked(experimentsApi.getPhaseResults).mockResolvedValue({
        workflow_results: [],
        service_latency: [],
        service_cache: [],
      });
      renderWithRouter(<ExperimentDetail experimentId={SAMPLE.id} onDeleted={() => {}} />);
      await screen.findByRole("heading", { level: 2, name: SAMPLE.name });
      fireEvent.mouseDown(screen.getByRole("tab", { name: "Observability" }), { button: 0 });
      const section = await screen.findByRole("region", { name: "Observability" });
      expect(await within(section).findByText("No measured phases yet")).toBeTruthy();
      expect(
        within(section).getByText(
          "The finished phases have no results: no load ran, or nothing was kept.",
        ),
      ).toBeTruthy();
      expect(within(section).queryByRole("img", { name: /^Latency/ })).toBeNull();
      expect(screen.queryByText("No completed phases yet")).toBeNull();
    });

    it("keeps a chart's size with a note when no phase reported its metric", async () => {
      vi.stubEnv("VITE_GRAFANA_URL", "");
      vi.mocked(experimentsApi.getExperiment).mockResolvedValue(SAMPLE);
      // No request was counted, so the error rate is undefined while latency is known.
      vi.mocked(experimentsApi.getPhaseResults).mockImplementation(async (_e, id) => {
        const r = recordedResults(id);
        return {
          ...r,
          workflow_results: r.workflow_results.map((w) => ({
            ...w,
            request_count: 0,
            error_count: 0,
          })),
        };
      });
      renderWithRouter(<ExperimentDetail experimentId={SAMPLE.id} onDeleted={() => {}} />);
      await screen.findByRole("heading", { level: 2, name: SAMPLE.name });
      fireEvent.mouseDown(screen.getByRole("tab", { name: "Observability" }), { button: 0 });
      const section = await screen.findByRole("region", { name: "Observability" });
      const latency = await within(section).findByRole("img", { name: /^Latency/ });
      expect(latency.querySelectorAll("[data-part='sample']")).toHaveLength(6);
      const errorCard = within(section)
        .getByRole("heading", { level: 3, name: "Error rate" })
        .closest("section > div") as HTMLElement;
      expect(within(errorCard).getByText("No measured value")).toBeTruthy();
      expect(within(errorCard).getByText("No finished phase reported this.")).toBeTruthy();
      expect(within(errorCard).queryByRole("img")).toBeNull();
    });
  });

  it("puts the tabs in the page header's tab band, with labelled panels", async () => {
    renderWithRouter(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />);
    const list = await screen.findByRole("tablist", { name: "Experiment views" });
    // The band sits right after the header, outside the scrolling body.
    const h1 = screen.getByRole("heading", { level: 1, name: "exp-1" });
    expect(h1.closest("header")?.nextElementSibling?.contains(list)).toBe(true);
    const overview = screen.getByRole("tab", { name: "Overview" });
    expect(overview.getAttribute("aria-selected")).toBe("true");
    const panel = await screen.findByRole("tabpanel");
    expect(panel.getAttribute("aria-labelledby")).toBe(overview.id);
    overview.focus();
    fireEvent.keyDown(overview, { key: "ArrowRight" });
    const phases = screen.getByRole("tab", { name: "Phases" });
    await vi.waitFor(() => expect(phases.getAttribute("aria-selected")).toBe("true"));
  });

  it("opens each view at its top, not at the last view's scroll position", async () => {
    renderWithRouter(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />);
    const panel = await screen.findByRole("tabpanel");
    const body = panel.parentElement as HTMLElement;
    body.scrollTop = 400;
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Phases" }), { button: 0 });
    await vi.waitFor(() =>
      expect(screen.getByRole("tab", { name: "Phases" }).getAttribute("aria-selected")).toBe(
        "true",
      ),
    );
    expect(body.scrollTop).toBe(0);
  });

  it("keeps inactive panels hidden and out of the tab order", async () => {
    renderWithRouter(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />);
    const overview = await screen.findByRole("tabpanel");
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Phases" }), { button: 0 });
    await vi.waitFor(() => expect(overview.hasAttribute("hidden")).toBe(true));
    // No display utility on the panel itself, which would override `hidden`
    // and leave an empty, focusable panel after the tablist.
    expect(overview.className).not.toMatch(/(^|\s)(grid|flex|block)(\s|$)/);
    expect(overview.children).toHaveLength(0);
    // Only the selected view is exposed as a tab panel.
    expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(
      screen.getByRole("tab", { name: "Phases" }).id,
    );
  });

  describe("polling while the experiment runs", () => {
    afterEach(() => {
      vi.useRealTimers();
    });
    const calls = () => vi.mocked(experimentsApi.getExperiment).mock.calls.length;

    it("polls every second in the mock build, whose phases last 8 s", async () => {
      env.isMock = true;
      vi.useFakeTimers({ shouldAdvanceTime: true });
      renderWithRouter(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />);
      await screen.findByRole("heading", { level: 2, name: EXPERIMENT.name });
      const before = calls();
      await vi.advanceTimersByTimeAsync(1_100);
      expect(calls()).toBeGreaterThan(before);
    });

    it("keeps polling every 5 s in operator builds", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      renderWithRouter(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />);
      await screen.findByRole("heading", { level: 2, name: EXPERIMENT.name });
      const before = calls();
      await vi.advanceTimersByTimeAsync(4_000);
      expect(calls()).toBe(before);
      await vi.advanceTimersByTimeAsync(1_500);
      expect(calls()).toBeGreaterThan(before);
    });
  });

  it("prints the error rate with the chart's one percent format", async () => {
    vi.mocked(experimentsApi.getExperimentResults).mockResolvedValue({
      ...(await experimentsApi.getExperimentResults("exp-1")),
      overall_error_rate: 0.0143,
    });
    renderWithRouter(<ExperimentDetail experimentId="exp-1" onDeleted={() => {}} />);
    expect(await screen.findByText("1.4%")).toBeTruthy();
    expect(screen.queryByText("1.43%")).toBeNull();
  });

  it("shows no sample panel in operator builds", async () => {
    const template = mockExperiments.find((e) => e.id === SAMPLE_EXPERIMENT_ID) as Experiment;
    vi.mocked(experimentsApi.getExperiment).mockResolvedValue(template);
    renderWithRouter(<ExperimentDetail experimentId={template.id} onDeleted={() => {}} />);
    await screen.findByRole("heading", { level: 2, name: template.name });
    expect(screen.queryByTestId("sample-run-panel")).toBeNull();
    expect(screen.queryByRole("img", { name: /^Browse p95/ })).toBeNull();
  });

  describe("the sample run's Overview (mock build)", () => {
    const template = mockExperiments.find((e) => e.id === SAMPLE_EXPERIMENT_ID) as Experiment;
    const DONE: Experiment = {
      ...template,
      status: "completed",
      started_at: "2026-06-01T00:00:00Z",
      completed_at: "2026-06-01T00:00:24Z",
      phases: template.phases.map((p, i) => ({
        ...p,
        status: "completed",
        started_at: new Date(Date.parse("2026-06-01T00:00:00Z") + i * 8000).toISOString(),
        completed_at: new Date(Date.parse("2026-06-01T00:00:08Z") + i * 8000).toISOString(),
      })),
    };
    const SAMPLE_RULE = {
      id: "rule-014",
      name: "catalog-latency-50ms",
      service: "productcatalogservice",
      enabled: true,
      priority: 50,
      mode: "inline" as const,
      action: { type: "fault_spec" as const, fault_spec_id: "spec-inline-latency-50ms" },
      created_at: "2026-06-01T00:00:00Z",
      updated_at: "2026-06-01T00:00:00Z",
    };
    const stored = (phaseId: string): PhaseResults => {
      const phase = DONE.phases.find((p) => p.id === phaseId);
      const rec = SAMPLE_RECORDED_RESULTS[phase?.name ?? ""];
      if (!phase || !rec) throw new Error(phaseId);
      return {
        workflow_results: [
          {
            phase_id: phaseId,
            workflow_id: "wf-browse-catalog",
            request_count: rec.request_count,
            error_count: 0,
            error_rate: rec.error_rate,
            throughput_rps: rec.request_count / 120,
            latency_p50_us: Math.round(rec.p50_ms * 1000),
            latency_p95_us: Math.round(rec.p95_ms * 1000),
            latency_p99_us: Math.round(rec.p99_ms * 1000),
            computed_at: "2026-06-01T00:00:24Z",
          },
        ],
        service_latency: [],
        service_cache: [],
      };
    };
    const total = Object.values(SAMPLE_RECORDED_RESULTS).reduce((n, r) => n + r.request_count, 0);

    beforeEach(() => {
      env.isMock = true;
      vi.mocked(experimentsApi.getExperiment).mockResolvedValue(DONE);
      vi.mocked(experimentsApi.getPhaseResults).mockImplementation(async (_e, id) => stored(id));
      vi.mocked(experimentsApi.getExperimentResults).mockResolvedValue({
        experiment_id: DONE.id,
        available: true,
        phase_count: 3,
        completed_phase_count: 3,
        total_request_count: total,
        total_error_count: 0,
        overall_error_rate: 0,
        worst_p99_us: 366_300,
        worst_p99_phase_id: "ph-sample-latency",
        best_p99_us: 14_600,
        best_p99_phase_id: "ph-sample-plain-end",
        computed_at: "2026-06-01T00:00:24Z",
      });
      vi.mocked(rulesApi.listRules).mockResolvedValue([SAMPLE_RULE]);
      vi.mocked(faultsApi.getFaultSpec).mockResolvedValue({
        id: "spec-inline-latency-50ms",
        name: "latency 50ms",
        category: "inline",
        fault_type: "latency",
        params: { delay: "50ms" },
        created_at: "2026-04-01T10:00:00Z",
      } as never);
    });

    const renderSample = async () => {
      renderWithRouter(<ExperimentDetail experimentId={DONE.id} onDeleted={() => {}} />);
      await screen.findByRole("heading", { level: 2, name: DONE.name });
    };

    it("shows the recorded browse p95 per phase first once the sample completes", async () => {
      for (const p of DONE.phases) engine.recorded.add(p.id);
      await renderSample();
      const chart = await screen.findByRole("img", { name: /^Browse p95/ });
      await vi.waitFor(() => {
        for (const p of DONE.phases) {
          const ms = SAMPLE_RECORDED_RESULTS[p.name]?.p95_ms.toFixed(1);
          expect(chart.getAttribute("aria-label")).toContain(`${ms} ms`);
        }
      });
      expect(screen.getByText("Recorded on 2026-08-25")).toBeTruthy();
      expect(screen.getByText("3 × 120 s, replayed fast")).toBeTruthy();
      // First on the page: before the summary heading and the tiles.
      const requests = tile("Requests");
      expect(
        chart.compareDocumentPosition(requests) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      const name = screen.getByRole("heading", { level: 2, name: DONE.name });
      expect(chart.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("says the run is a fast replay of the recorded 3 × 120 s run, and counts requests exactly", async () => {
      for (const p of DONE.phases) engine.recorded.add(p.id);
      await renderSample();
      const note = await screen.findByText(/^Replay of a run recorded on 2026-08-25/);
      expect(note.textContent).toContain("3 × 120 s of browse load at 3 journeys/s");
      expect(note.textContent).toContain("played back fast, 8 s per phase here");
      await vi.waitFor(() => expect(note.textContent).toContain("2,495 in all"));
      expect(tile("Requests").textContent).toContain("2,495");
      expect(screen.getByText(byTextContent(/^0 of 2,495$/))).toBeTruthy();
      expect(document.body.textContent).not.toMatch(/2\.5k/);
    });

    it("summarises what the visitor saw, with next steps", async () => {
      for (const p of DONE.phases) engine.recorded.add(p.id);
      await renderSample();
      const heading = await screen.findByRole("heading", { name: "What you just saw" });
      const card = heading.closest(".rounded-lg") as HTMLElement;
      await vi.waitFor(() => expect(card.textContent).toContain("adding 50 ms"));
      expect(card.textContent).toContain("10.5 ms");
      expect(card.textContent).toContain("364.9 ms");
      expect(card.textContent).toContain("8.4 ms");
      expect(card.textContent).toContain("+354.4 ms");
      expect(card.textContent).toContain("productcatalogservice");
      const hrefs = within(card)
        .getAllByRole("link")
        .map((a) => a.getAttribute("href"));
      expect(hrefs).toEqual([
        "/#measured",
        "/rules?selected=rule-014",
        "/faults?selected=spec-inline-latency-50ms",
        "/phases/ph-sample-plain",
        "/phases/ph-sample-latency",
        "/phases/ph-sample-plain-end",
      ]);
    });

    it("sets the service name in mono in the summary", async () => {
      for (const p of DONE.phases) engine.recorded.add(p.id);
      await renderSample();
      const heading = await screen.findByRole("heading", { name: "What you just saw" });
      const card = heading.closest(".rounded-lg") as HTMLElement;
      await vi.waitFor(() => expect(card.textContent).toContain("adding 50 ms"));
      const names = within(card).getAllByText("productcatalogservice");
      expect(names).toHaveLength(2);
      for (const n of names) expect(n.className).toContain("font-mono");
    });

    it("never labels recorded figures simulated while the run is in flight", async () => {
      const MIDRUN: Experiment = {
        ...DONE,
        status: "running",
        completed_at: undefined,
        phases: DONE.phases.map((p, i) =>
          i === 0
            ? p
            : i === 1
              ? { ...p, status: "running", completed_at: undefined }
              : { ...p, status: "pending", started_at: undefined, completed_at: undefined },
        ),
      };
      engine.recorded.add(DONE.phases[0]?.id ?? "");
      vi.mocked(experimentsApi.getExperiment).mockResolvedValue(MIDRUN);
      renderWithRouter(<ExperimentDetail experimentId={DONE.id} onDeleted={() => {}} />);
      const chart = await screen.findByRole("img", { name: /^Browse p95/ });
      await vi.waitFor(() => expect(chart.getAttribute("aria-label")).toContain("10.5 ms"));
      const panel = chart.closest("[data-testid=sample-run-panel]") as HTMLElement;
      expect(within(panel).queryByText("Simulated")).toBeNull();
      // The date, the caption and the summary wait for the whole run.
      expect(within(panel).queryByText(/Recorded on/)).toBeNull();
      expect(screen.queryByRole("heading", { name: "What you just saw" })).toBeNull();
    });

    it("shows no badge before any phase has finished", async () => {
      const PLANNED: Experiment = {
        ...DONE,
        status: "planned",
        started_at: undefined,
        completed_at: undefined,
        phases: DONE.phases.map((p) => ({
          ...p,
          status: "pending",
          started_at: undefined,
          completed_at: undefined,
        })),
      };
      vi.mocked(experimentsApi.getExperiment).mockResolvedValue(PLANNED);
      renderWithRouter(<ExperimentDetail experimentId={DONE.id} onDeleted={() => {}} />);
      const chart = await screen.findByRole("img", { name: /^Browse p95/ });
      const panel = chart.closest("[data-testid=sample-run-panel]") as HTMLElement;
      expect(within(panel).queryByText("Simulated")).toBeNull();
    });

    it("labels a modified sample simulated and shows no summary", async () => {
      await renderSample();
      const chart = await screen.findByRole("img", { name: /^Browse p95/ });
      const panel = chart.closest("[data-testid=sample-run-panel]") as HTMLElement;
      expect(within(panel).getByText("Simulated")).toBeTruthy();
      expect(screen.queryByText(/Recorded on/)).toBeNull();
      expect(screen.queryByRole("heading", { name: "What you just saw" })).toBeNull();
      // The replay note stays, without the request clause it cannot vouch for.
      expect(screen.getByText(/^Replay of a run recorded on/).textContent).not.toContain("in all");
    });
  });
});
