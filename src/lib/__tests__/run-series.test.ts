import {
  SAMPLE_EXPERIMENT_ID,
  SAMPLE_RECORDED_RESULTS,
  mockExperiments,
} from "@/lib/api/mock-fixtures";
import type { PhaseMetrics } from "@/lib/phase-metrics";
import { runSeries } from "@/lib/run-series";
import type { PhaseSummary } from "@/types/api";
import { describe, expect, it } from "vitest";

const sample = mockExperiments.find((e) => e.id === SAMPLE_EXPERIMENT_ID);
if (!sample) throw new Error("sample experiment missing");
const PHASES = sample.phases;

/** What the Phases tab would hold for the sample: its recorded figures. */
function recordedMetrics(phases: readonly PhaseSummary[]): Map<string, PhaseMetrics> {
  const out = new Map<string, PhaseMetrics>();
  for (const p of phases) {
    const rec = SAMPLE_RECORDED_RESULTS[p.name];
    if (!rec) continue;
    out.set(p.id, {
      source: "harvested",
      request_count: rec.request_count,
      error_count: 0,
      error_rate: rec.error_rate,
      rps: rec.request_count / 120,
      p50_us: Math.round(rec.p50_ms * 1000),
      p95_us: Math.round(rec.p95_ms * 1000),
      p99_us: Math.round(rec.p99_ms * 1000),
    });
  }
  return out;
}

describe("runSeries", () => {
  it("lays the sample's phases end to end on the planned timeline", () => {
    const { windows } = runSeries(PHASES, recordedMetrics(PHASES));
    expect(windows.map((w) => [w.name, w.from, w.to, w.fault])).toEqual([
      ["plain", 0, 120, false],
      ["catalog-latency-50ms", 120, 240, true],
      ["plain-end", 240, 360, false],
    ]);
  });

  it("puts one sample per measured phase at the middle of its window", () => {
    const { samples } = runSeries(PHASES, recordedMetrics(PHASES));
    expect(samples.map((s) => s.t)).toEqual([60, 180, 300]);
    expect(samples.map((s) => s.p95Ms)).toEqual([10.5, 364.9, 8.4]);
    expect(samples.map((s) => s.p50Ms)).toEqual([7, 76, 5.8]);
    expect(samples.map((s) => s.rps)).toEqual([817 / 120, 859 / 120, 819 / 120]);
    expect(samples.map((s) => s.errorPct)).toEqual([0, 0, 0]);
  });

  it("keeps a pending phase's window and gives it no sample", () => {
    const metrics = recordedMetrics(PHASES);
    metrics.delete(PHASES[2]?.id ?? "");
    const { windows, samples } = runSeries(PHASES, metrics);
    expect(windows).toHaveLength(3);
    expect(samples.map((s) => s.phaseId)).toEqual([PHASES[0]?.id, PHASES[1]?.id]);
  });

  it("uses a phase's measured length when it has no planned one", () => {
    const phases: PhaseSummary[] = [
      {
        ...(PHASES[0] as PhaseSummary),
        workflows: [{ workflow_id: "wf" }],
        started_at: "2026-06-01T00:00:00Z",
        completed_at: "2026-06-01T00:00:30Z",
      },
      {
        ...(PHASES[1] as PhaseSummary),
        workflows: [{ workflow_id: "wf" }],
        started_at: undefined,
        completed_at: undefined,
      },
    ];
    const { windows } = runSeries(phases, new Map());
    expect(windows.map((w) => [w.from, w.to])).toEqual([[0, 30]]);
  });
});
