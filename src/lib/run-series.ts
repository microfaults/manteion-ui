/**
 * The run's Observability charts: each phase's window on the planned
 * timeline, and one sample per measured phase at the midpoint of its window.
 * Phases are summarised once when they end (zeus reports a final summary, and
 * the sample's recording kept only per-phase figures), so there is no
 * per-interval series to draw and none is made up here.
 */
import { type PhaseMetrics, phaseDurationMs, plannedPhaseMs } from "@/lib/phase-metrics";
import type { PhaseSummary } from "@/types/api";

export interface PhaseWindow {
  phaseId: string;
  name: string;
  /** Seconds from the start of the run. */
  from: number;
  to: number;
  /** The phase attaches fault rules. */
  fault: boolean;
}

export interface PhaseSample {
  phaseId: string;
  /** Midpoint of the phase's window, in seconds. */
  t: number;
  rps?: number;
  p50Ms?: number;
  p95Ms?: number;
  /** Percent. */
  errorPct?: number;
}

export interface RunSeries {
  windows: PhaseWindow[];
  samples: PhaseSample[];
}

export function runSeries(
  phases: readonly PhaseSummary[],
  metrics: ReadonlyMap<string, PhaseMetrics>,
): RunSeries {
  const ordered = [...phases].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const windows: PhaseWindow[] = [];
  const samples: PhaseSample[] = [];
  let at = 0;
  for (const p of ordered) {
    const ms = plannedPhaseMs(p) ?? phaseDurationMs(p);
    if (ms == null) continue;
    const from = at;
    const to = at + ms / 1000;
    at = to;
    windows.push({ phaseId: p.id, name: p.name, from, to, fault: p.rule_ids.length > 0 });
    const m = metrics.get(p.id);
    if (!m) continue;
    samples.push({
      phaseId: p.id,
      t: (from + to) / 2,
      rps: m.rps,
      p50Ms: m.p50_us != null ? m.p50_us / 1000 : undefined,
      p95Ms: m.p95_us != null ? m.p95_us / 1000 : undefined,
      errorPct: m.error_rate != null ? m.error_rate * 100 : undefined,
    });
  }
  return { windows, samples };
}
