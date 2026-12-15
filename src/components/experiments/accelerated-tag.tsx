import { MOCK_PHASE_STEP_MS, isEngineDrivenPhase } from "@/lib/api/mock-experiments";
import { IS_MOCK } from "@/lib/env";
import { type PhaseProgress, phaseProgress } from "@/lib/phase-metrics";

/** Mock build only: a phase the mock engine drives advances on a fixed short
 *  step, not its plan. Fixture phases with fixed timings carry no tag. */
export function AcceleratedTag({ phaseId }: { phaseId: string }) {
  if (!IS_MOCK || !isEngineDrivenPhase(phaseId)) return null;
  return (
    <span
      className="ml-1.5 rounded border border-border px-1 py-px text-[10px] text-muted-foreground"
      title={`Phases advance every ${MOCK_PHASE_STEP_MS / 1000} seconds in this simulation`}
    >
      accelerated
    </span>
  );
}

/** Progress as the visitor will experience it: a phase the mock engine drives
 *  ends after its fixed step, so it is measured against that step rather than
 *  the planned duration (which would read "3 s / 2 min" for a phase that ends
 *  at 8 s). Real phases, and every operator build, use the plan. */
export function displayProgress(
  phase: {
    id: string;
    started_at?: string | null;
    completed_at?: string | null;
    workflows: readonly { duration_sec?: number }[];
  },
  now: number = Date.now(),
): PhaseProgress | null {
  const accelerated = IS_MOCK && isEngineDrivenPhase(phase.id);
  const progress = phaseProgress(phase, now, accelerated ? MOCK_PHASE_STEP_MS : undefined);
  // The engine ends the phase at the step; until the next poll shows that,
  // never read past it ("11 s / 8 s").
  if (progress && accelerated) {
    return { ...progress, elapsedMs: Math.min(progress.elapsedMs, MOCK_PHASE_STEP_MS) };
  }
  return progress;
}
