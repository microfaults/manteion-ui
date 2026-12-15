import { PhaseTimeline } from "@/components/experiments/phase-timeline";
import * as engine from "@/lib/api/mock-experiments";
import { pickOption } from "@/test-utils/select";
import { byTextContent } from "@/test-utils/text";
import type { Experiment, PhaseSummary } from "@/types/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  experimentsApi: { getPhaseResults: vi.fn() },
  zeusRunsApi: { getRun: vi.fn(), getRunStats: vi.fn() },
  phasesApi: { getPhaseFaults: vi.fn() },
}));
import { experimentsApi, phasesApi, zeusRunsApi } from "@/lib/api";

const env = vi.hoisted(() => ({ isMock: false }));
vi.mock("@/lib/env", () => ({
  get IS_MOCK() {
    return env.isMock;
  },
}));

const NOW = Date.parse("2026-06-01T00:10:00Z");
const RULES = [
  { id: "rule-1", name: "hang-catalog", service: "productcatalog", enabled: true },
  { id: "rule-2", name: "slow-cart", service: "cartservice", enabled: false },
];
const EMPTY = { workflow_results: [], service_latency: [], service_cache: [] };
const HARVESTED = {
  ...EMPTY,
  workflow_results: [
    {
      phase_id: "ph-baseline",
      workflow_id: "wf-checkout",
      request_count: 31_380,
      error_count: 66,
      error_rate: 0.0021,
      throughput_rps: 104.6,
      latency_p50_us: 18_400,
      latency_p95_us: 42_100,
      latency_p99_us: 61_200,
    },
  ],
};

const phase = (
  over: Partial<PhaseSummary> & Pick<PhaseSummary, "id" | "name" | "status">,
): PhaseSummary => ({
  workflows: [{ workflow_id: "wf-checkout", vus: 25, duration_sec: 300 }],
  frozen_services: [],
  rule_ids: [],
  ...over,
});
const experiment = (
  phases: PhaseSummary[],
  status: Experiment["status"] = "running",
): Experiment => ({
  id: "exp-1",
  name: "checkout-p99",
  status,
  targeted_services: [],
  created_at: "2026-06-01T00:00:00Z",
  started_at: "2026-06-01T00:00:00Z",
  phases,
});

function wrap(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{ui}</QueryClientProvider>;
}
const row = (name: string) => screen.getByRole("listitem", { name: `Phase ${name}` });

describe("PhaseTimeline", () => {
  it("reads a k6 rate as journeys/s and keeps the configured duration verbatim", () => {
    const exp = experiment([
      phase({
        id: "ph-plain",
        name: "plain",
        status: "pending",
        workflows: [{ workflow_id: "wf-browse", vus: 10, rate_rps: 3, duration_sec: 120 }],
      }),
    ]);
    render(wrap(<PhaseTimeline experiment={exp} rules={[]} workflowNames={{}} />));
    const plain = row("plain");
    expect(within(plain).getByText(byTextContent(/10 VUs · 3 journeys\/s · 120s$/))).toBeTruthy();
    expect(plain.textContent).not.toMatch(/\brps\b/i);
  });

  beforeEach(() => {
    env.isMock = false;
    vi.clearAllMocks();
    vi.mocked(experimentsApi.getPhaseResults).mockImplementation(async (_e, phaseId) =>
      phaseId === "ph-baseline" ? HARVESTED : EMPTY,
    );
    vi.mocked(zeusRunsApi.getRun).mockImplementation(async (id) => ({
      id,
      status: id === "run-iso" ? "running" : "completed",
    }));
    vi.mocked(zeusRunsApi.getRunStats).mockResolvedValue(undefined);
    vi.mocked(phasesApi.getPhaseFaults).mockResolvedValue({
      frozen_services: [],
      phase_rules: [],
      fault_events: [
        {
          id: "fe-1",
          source: "cachebox",
          service: "cartservice",
          kind: "cachebox:replay",
          started_at: "2026-06-01T00:07:00Z",
        },
      ],
    });
  });

  it("renders completed results, time-based progress with live zeus status, rule/frozen chips, the disabled-rule warning, and per-phase actions", async () => {
    const onPhaseAction = vi.fn();
    const exp = experiment([
      phase({
        id: "ph-baseline",
        name: "baseline",
        position: 0,
        status: "completed",
        started_at: "2026-06-01T00:00:00Z",
        completed_at: "2026-06-01T00:05:00Z",
        workflows: [
          {
            workflow_id: "wf-checkout",
            vus: 25,
            duration_sec: 300,
            zeus_run_id: "run-base",
            dataset_id: "ds-users",
          },
        ],
      }),
      phase({
        id: "ph-iso",
        name: "isolation-productcatalog",
        position: 1,
        status: "running",
        started_at: "2026-06-01T00:06:36Z",
        workflows: [
          { workflow_id: "wf-checkout", vus: 25, duration_sec: 300, zeus_run_id: "run-iso" },
        ],
        rule_ids: ["rule-1"],
        frozen_services: [{ service: "cartservice", mode: "replay" }],
      }),
      phase({
        id: "ph-combined",
        name: "combined",
        position: 2,
        status: "pending",
        rule_ids: ["rule-1", "rule-2"],
      }),
    ]);
    render(
      wrap(
        <PhaseTimeline
          experiment={exp}
          rules={RULES}
          workflowNames={{ "wf-checkout": "checkout-burst" }}
          onPhaseAction={onPhaseAction}
          now={NOW}
        />,
      ),
    );

    const baseline = row("baseline");
    expect(await within(baseline).findByText("61.2 ms")).toBeTruthy();
    expect(within(baseline).getByText("105 req/s")).toBeTruthy();
    expect(within(baseline).getByText("0.21%")).toBeTruthy();
    expect(within(baseline).getByText("checkout-burst")).toBeTruthy();
    expect(within(baseline).getByText("ds-users")).toBeTruthy();
    expect(within(baseline).queryByText(/via zeus run stats/)).toBeNull();

    const iso = row("isolation-productcatalog");
    expect(
      within(iso).getByText(byTextContent(/3 min 24 s \/ 5 min · 68% · time-based/)),
    ).toBeTruthy();
    expect((within(iso).getByRole("progressbar") as HTMLProgressElement).value).toBe(68);
    expect(within(iso).getByText("hang-catalog")).toBeTruthy();
    expect(within(iso).getByText("cartservice")).toBeTruthy();
    expect(within(iso).getByText(/metrics land when the phase completes/i)).toBeTruthy();
    expect(await within(iso).findByText(/run-iso · running/)).toBeTruthy();
    fireEvent.click(within(iso).getByRole("button", { name: "Pause" }));
    expect(onPhaseAction).toHaveBeenLastCalledWith(expect.objectContaining({ id: "ph-iso" }), {
      type: "pause",
    });
    // The list is portaled outside the row, so the option comes from the screen.
    await pickOption(userEvent.setup(), within(iso).getByLabelText(/stop status/i), "skipped");
    fireEvent.click(within(iso).getByRole("button", { name: "Stop" }));
    expect(onPhaseAction).toHaveBeenLastCalledWith(expect.objectContaining({ id: "ph-iso" }), {
      type: "stop",
      status: "skipped",
    });

    const combined = row("combined");
    expect(within(combined).getByText(/1 attached rule is disabled/i)).toBeTruthy();
    expect(within(combined).getByText("disabled")).toBeTruthy();
    expect(within(combined).queryByRole("button", { name: /start now/i })).toBeNull();
    // results are only fetched for terminal phases
    expect(experimentsApi.getPhaseResults).toHaveBeenCalledTimes(1);
  });

  it("falls back to zeus run stats for run-only phases, shows failure reasons from zeus, loads fault events on demand, and offers Start now when nothing is in flight", async () => {
    const onPhaseAction = vi.fn();
    vi.mocked(experimentsApi.getPhaseResults).mockResolvedValue(EMPTY);
    vi.mocked(zeusRunsApi.getRunStats).mockResolvedValue({
      run_id: "run-b",
      status: "completed",
      duration_ms: 300_000,
      iterations: 10,
      requests_sent: 3_000,
      requests_ok: 2_970,
      requests_dropped: 30,
      latency_p50_us: 9_000,
      latency_p95_us: 20_000,
      latency_p99_us: 24_800,
    });
    vi.mocked(zeusRunsApi.getRun).mockImplementation(async (id) =>
      id === "run-f"
        ? { id, status: "failed", reason: "k6 exited 99" }
        : { id, status: "completed", reason: "thresholds breached" },
    );
    const exp = experiment([
      phase({
        id: "ph-b",
        name: "baseline",
        position: 0,
        status: "completed",
        started_at: "2026-06-01T00:00:00Z",
        completed_at: "2026-06-01T00:05:00Z",
        workflows: [
          { workflow_id: "wf-checkout", vus: 25, duration_sec: 300, zeus_run_id: "run-b" },
        ],
      }),
      phase({
        id: "ph-f",
        name: "isolation-adservice",
        position: 1,
        status: "failed",
        started_at: "2026-06-01T00:05:00Z",
        completed_at: "2026-06-01T00:06:00Z",
        workflows: [
          { workflow_id: "wf-checkout", vus: 25, duration_sec: 300, zeus_run_id: "run-f" },
        ],
      }),
      phase({
        id: "ph-gate",
        name: "isolation-gated",
        position: 2,
        status: "failed",
        started_at: "2026-06-01T00:06:00Z",
        completed_at: "2026-06-01T00:06:00Z",
        failure_reason:
          'preload gate: baseline recorded zero entries for frozen service "cartservice"',
      }),
      phase({ id: "ph-c", name: "combined", position: 3, status: "pending" }),
    ]);
    render(
      wrap(
        <PhaseTimeline experiment={exp} rules={RULES} onPhaseAction={onPhaseAction} now={NOW} />,
      ),
    );

    const baseline = row("baseline");
    expect(await within(baseline).findByText(/via zeus run stats/)).toBeTruthy();
    expect(within(baseline).getByText("24.8 ms")).toBeTruthy(); // one decimal
    expect(within(baseline).getByText("1.0%")).toBeTruthy(); // 30 / 3000
    expect(within(baseline).getByText(/30 iterations dropped/)).toBeTruthy();
    expect(await within(baseline).findByText(/thresholds breached/)).toBeTruthy();

    const failed = row("isolation-adservice");
    expect(await within(failed).findByText("k6 exited 99")).toBeTruthy();
    const gated = row("isolation-gated");
    expect(within(gated).getByText(/preload gate: baseline recorded zero entries/)).toBeTruthy();
    expect(await within(gated).findByText(/no load ran/i)).toBeTruthy();

    const details = within(baseline)
      .getByText("Fault events")
      .closest("details") as HTMLDetailsElement;
    details.open = true;
    fireEvent(details, new Event("toggle"));
    await waitFor(() => expect(phasesApi.getPhaseFaults).toHaveBeenCalledWith("ph-b"));
    expect(await within(baseline).findByText(/cachebox:replay/)).toBeTruthy();

    fireEvent.click(within(row("combined")).getByRole("button", { name: /start now/i }));
    expect(onPhaseAction).toHaveBeenLastCalledWith(expect.objectContaining({ id: "ph-c" }), {
      type: "start",
    });
  });

  describe("accelerated tag", () => {
    afterEach(() => {
      vi.clearAllTimers();
      vi.useRealTimers();
    });

    /** Starts a one-phase experiment in the mock engine and returns it. */
    function startInEngine() {
      vi.useFakeTimers();
      const exp = engine.mockCreate({
        name: "visitor-run",
        phases: [
          {
            name: "baseline",
            workflows: [{ workflow_id: "wf-checkout-burst", vus: 5, duration_sec: 60 }],
            frozen_services: [],
            rule_ids: [],
          },
        ],
      });
      engine.mockStart(exp.id);
      return engine.mockGet(exp.id);
    }

    it("tags a phase the mock engine started", () => {
      const exp = startInEngine();
      env.isMock = true;
      render(wrap(<PhaseTimeline experiment={exp} rules={[]} />));
      const tag = within(row("baseline")).getByText("accelerated");
      expect(tag.getAttribute("title")).toBe("Phases advance every 8 seconds in this simulation");
    });

    it("does not tag the running fixture phase, whose timing is fixed", () => {
      env.isMock = true;
      const exp = engine.mockGet("exp-001");
      expect(exp.phases.find((p) => p.name === "isolation-shippingservice")?.status).toBe(
        "running",
      );
      render(wrap(<PhaseTimeline experiment={exp} rules={[]} />));
      expect(within(row("isolation-shippingservice")).getByText(/time-based/)).toBeTruthy();
      expect(screen.queryByText("accelerated")).toBeNull();
    });

    it("never tags in operator builds", () => {
      const exp = startInEngine();
      render(wrap(<PhaseTimeline experiment={exp} rules={[]} />));
      expect(within(row("baseline")).queryByText("accelerated")).toBeNull();
    });

    it("measures an engine-driven phase against the 8 s step, not its 60 s plan", () => {
      const exp = startInEngine();
      env.isMock = true;
      const start = Date.parse(exp.phases[0]?.started_at ?? "");
      render(wrap(<PhaseTimeline experiment={exp} rules={[]} now={start + 3_000} />));
      expect(
        within(row("baseline")).getByText(byTextContent(/^3 s \/ 8 s · 38% · time-based/)),
      ).toBeTruthy();
    });

    it("never reads past the 8 s step while the next poll is due", () => {
      const exp = startInEngine();
      env.isMock = true;
      const start = Date.parse(exp.phases[0]?.started_at ?? "");
      render(wrap(<PhaseTimeline experiment={exp} rules={[]} now={start + 11_000} />));
      expect(
        within(row("baseline")).getByText(byTextContent(/^8 s \/ 8 s · 100% · time-based/)),
      ).toBeTruthy();
      expect(screen.queryByText(/11 s \/ 8 s/)).toBeNull();
    });

    it("keeps the plan's length in operator builds", () => {
      const exp = startInEngine();
      const start = Date.parse(exp.phases[0]?.started_at ?? "");
      render(wrap(<PhaseTimeline experiment={exp} rules={[]} now={start + 3_000} />));
      expect(within(row("baseline")).getByText(byTextContent(/^3 s \/ 1 min · 5%/))).toBeTruthy();
    });
  });

  it("shows a skeleton, never Loading results…, while a phase's results load", async () => {
    vi.mocked(experimentsApi.getPhaseResults).mockImplementation(() => new Promise(() => {}));
    const exp = experiment([
      phase({
        id: "ph-baseline",
        name: "baseline",
        position: 0,
        status: "completed",
        started_at: "2026-06-01T00:00:00Z",
        completed_at: "2026-06-01T00:05:00Z",
      }),
    ]);
    render(
      wrap(<PhaseTimeline experiment={exp} rules={RULES} onPhaseAction={() => {}} now={NOW} />),
    );
    const baseline = row("baseline");
    await waitFor(() => expect(baseline.querySelector("[aria-busy='true']")).toBeTruthy());
    expect(within(baseline).queryByText(/Loading/)).toBeNull();
  });

  it("shows a skeleton while fault events load", async () => {
    vi.mocked(phasesApi.getPhaseFaults).mockImplementation(() => new Promise(() => {}));
    const exp = experiment([
      phase({
        id: "ph-baseline",
        name: "baseline",
        position: 0,
        status: "completed",
        started_at: "2026-06-01T00:00:00Z",
        completed_at: "2026-06-01T00:05:00Z",
      }),
    ]);
    render(
      wrap(<PhaseTimeline experiment={exp} rules={RULES} onPhaseAction={() => {}} now={NOW} />),
    );
    const baseline = row("baseline");
    await within(baseline).findByText("105 req/s");
    const details = within(baseline)
      .getByText("Fault events")
      .closest("details") as HTMLDetailsElement;
    details.open = true;
    fireEvent(details, new Event("toggle"));
    await waitFor(() => expect(phasesApi.getPhaseFaults).toHaveBeenCalledWith("ph-baseline"));
    expect(details.querySelector("[aria-busy='true']")).toBeTruthy();
    expect(within(details).queryByText(/Loading/)).toBeNull();
  });
});
