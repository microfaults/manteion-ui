import { usePhaseMetrics, usePhasesMetrics } from "@/lib/use-phase-metrics";
import type { PhaseResults, PhaseSummary } from "@/types/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  experimentsApi: { getPhaseResults: vi.fn() },
  zeusRunsApi: { getRunStats: vi.fn() },
}));
import { experimentsApi, zeusRunsApi } from "@/lib/api";

const phase = (id: string, status: PhaseSummary["status"], runId?: string): PhaseSummary => ({
  id,
  name: id,
  position: 0,
  status,
  workflows: [{ workflow_id: "wf", duration_sec: 120, ...(runId ? { zeus_run_id: runId } : {}) }],
  frozen_services: [],
  rule_ids: [],
});

const harvested = (phaseId: string): PhaseResults => ({
  workflow_results: [
    {
      phase_id: phaseId,
      workflow_id: "wf",
      request_count: 817,
      error_count: 0,
      error_rate: 0,
      throughput_rps: 817 / 120,
      latency_p50_us: 7000,
      latency_p95_us: 10500,
      latency_p99_us: 39500,
      computed_at: "2026-06-01T00:02:00Z",
    },
  ],
  service_latency: [],
  service_cache: [],
});

const EMPTY: PhaseResults = { workflow_results: [], service_latency: [], service_cache: [] };

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { qc, wrapper };
}

describe("usePhasesMetrics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(experimentsApi.getPhaseResults).mockImplementation(async (_e, id) =>
      id === "ph-done" ? harvested(id) : EMPTY,
    );
    vi.mocked(zeusRunsApi.getRunStats).mockResolvedValue({
      run_id: "run-f",
      iterations: 100,
      requests_sent: 100,
      requests_ok: 90,
      requests_dropped: 0,
      duration_ms: 10_000,
      latency_p50_us: 5000,
      latency_p95_us: 9000,
      latency_p99_us: 12000,
    });
  });

  it("gives harvested metrics, the zeus fallback, and nothing for a pending phase", async () => {
    const { wrapper } = setup();
    const phases = [
      phase("ph-done", "completed"),
      phase("ph-failed", "failed", "run-f"),
      phase("ph-next", "pending"),
    ];
    const { result } = renderHook(() => usePhasesMetrics("exp-1", phases), { wrapper });
    await waitFor(() => expect(result.current.get("ph-failed")?.metrics).toBeDefined());
    expect(result.current.get("ph-done")?.metrics).toMatchObject({
      source: "harvested",
      p95_us: 10500,
    });
    expect(result.current.get("ph-failed")?.metrics).toMatchObject({
      source: "zeus",
      request_count: 100,
    });
    expect(result.current.has("ph-next")).toBe(false);
    expect(zeusRunsApi.getRunStats).toHaveBeenCalledWith("run-f");
    expect(experimentsApi.getPhaseResults).not.toHaveBeenCalledWith("exp-1", "ph-next");
  });

  it("shares its cache with usePhaseMetrics", async () => {
    const { qc, wrapper } = setup();
    qc.setQueryData(["phase-results", "exp-1", "ph-done"], harvested("ph-done"));
    const phases = [phase("ph-done", "completed")];
    const { result } = renderHook(
      () => ({
        all: usePhasesMetrics("exp-1", phases),
        one: usePhaseMetrics("exp-1", phases[0]),
      }),
      { wrapper },
    );
    expect(result.current.all.get("ph-done")?.metrics?.p95_us).toBe(10500);
    expect(result.current.one.metrics?.p95_us).toBe(10500);
    expect(experimentsApi.getPhaseResults).not.toHaveBeenCalled();
  });

  it("asks zeus once for a run two phases share", async () => {
    const { wrapper } = setup();
    const phases = [phase("ph-a", "failed", "run-f"), phase("ph-b", "failed", "run-f")];
    const { result } = renderHook(() => usePhasesMetrics("exp-1", phases), { wrapper });
    await waitFor(() => expect(result.current.get("ph-b")?.metrics).toBeDefined());
    expect(result.current.get("ph-a")?.metrics?.source).toBe("zeus");
    expect(zeusRunsApi.getRunStats).toHaveBeenCalledTimes(1);
  });
});
