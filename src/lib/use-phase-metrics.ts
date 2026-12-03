/**
 * One hook for "what did this phase measure": harvested results from
 * manteion (`…/phases/{id}/results`), else — for run-only phases the harvester
 * skipped — zeus's final run stats by the `zeus_run_id` stamped on the phase
 * workflow. Only terminal phases are queried; results never change once
 * written, so they are cached indefinitely.
 */
import { experimentsApi, zeusRunsApi } from "@/lib/api";
import { type PhaseMetrics, metricsFromResults, metricsFromZeusStats } from "@/lib/phase-metrics";
import type { PhaseResults, PhaseSummary } from "@/types/api";
import { useQueries, useQuery } from "@tanstack/react-query";

export interface PhaseMetricsState {
  metrics: PhaseMetrics | undefined;
  results: PhaseResults | undefined;
  isLoading: boolean;
  error: unknown;
}

const measurable = (p: PhaseSummary | undefined) =>
  !!p && (p.status === "completed" || p.status === "failed");

export function usePhaseMetrics(
  experimentId: string,
  phase: PhaseSummary | undefined,
  enabled = true,
): PhaseMetricsState {
  const phaseId = phase?.id ?? "";
  const wanted = enabled && measurable(phase);
  const results = useQuery({
    queryKey: ["phase-results", experimentId, phaseId],
    queryFn: () => experimentsApi.getPhaseResults(experimentId, phaseId),
    enabled: wanted,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });
  const harvested = results.data ? metricsFromResults(results.data) : undefined;
  const runId = phase?.workflows.find((w) => w.zeus_run_id)?.zeus_run_id ?? "";
  const needZeus = wanted && results.isSuccess && !harvested && runId !== "";
  const zeus = useQuery({
    queryKey: ["zeus-run-stats", runId],
    queryFn: () => zeusRunsApi.getRunStats(runId),
    enabled: needZeus,
    staleTime: 60_000,
    retry: false,
  });
  return {
    metrics: harvested ?? (zeus.data ? metricsFromZeusStats(zeus.data) : undefined),
    results: results.data,
    isLoading: wanted && (results.isLoading || (needZeus && zeus.isLoading)),
    error: results.error ?? zeus.error,
  };
}

/** usePhaseMetrics for every phase of a run at once, under the same query
 *  keys and options, so the Phases and Observability tabs share one cache.
 *  Keyed by phase id; pending and running phases have no entry. */
export function usePhasesMetrics(
  experimentId: string,
  phases: readonly PhaseSummary[],
): ReadonlyMap<string, PhaseMetricsState> {
  const wanted = phases.filter(measurable);
  const results = useQueries({
    queries: wanted.map((p) => ({
      queryKey: ["phase-results", experimentId, p.id],
      queryFn: () => experimentsApi.getPhaseResults(experimentId, p.id),
      staleTime: Number.POSITIVE_INFINITY,
      retry: false,
    })),
  });
  const runIds = wanted.map((p, i) => {
    const r = results[i];
    const harvested = r?.data ? metricsFromResults(r.data) : undefined;
    const runId = p.workflows.find((w) => w.zeus_run_id)?.zeus_run_id ?? "";
    return r?.isSuccess && !harvested && runId !== "" ? runId : "";
  });
  // Only phases that need the fallback get a zeus query, so no two queries
  // share a key.
  const zeusRunIds = [...new Set(runIds.filter((id) => id !== ""))];
  const zeusQueries = useQueries({
    queries: zeusRunIds.map((runId) => ({
      queryKey: ["zeus-run-stats", runId],
      queryFn: () => zeusRunsApi.getRunStats(runId),
      staleTime: 60_000,
      retry: false,
    })),
  });
  const zeusByRun = new Map(zeusRunIds.map((id, i) => [id, zeusQueries[i]]));
  const out = new Map<string, PhaseMetricsState>();
  wanted.forEach((p, i) => {
    const r = results[i];
    const z = zeusByRun.get(runIds[i] ?? "");
    const needZeus = runIds[i] !== "";
    const harvested = r?.data ? metricsFromResults(r.data) : undefined;
    out.set(p.id, {
      metrics: harvested ?? (needZeus && z?.data ? metricsFromZeusStats(z.data) : undefined),
      results: r?.data,
      isLoading: !!r?.isLoading || (needZeus && !!z?.isLoading),
      error: r?.error ?? z?.error ?? null,
    });
  });
  return out;
}
