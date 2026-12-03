/**
 * RunProgress: where a running experiment is. A PhasePill track in run order
 * (each pill links to its phase and opens its hover card), the active phase's
 * StatusPill with "Phase 2 of 3 · name", and its time-based progress with
 * the percentage as text, so the bar is never the only signal and nothing
 * here has to move for a reader who asked for reduced motion.
 */
import { AcceleratedTag, displayProgress } from "@/components/experiments/accelerated-tag";
import { PhaseHoverCard } from "@/components/phase-hover-card";
import { PhasePill } from "@/components/phase-pill";
import { StatusPill } from "@/components/status-pill";
import { baselinePhase } from "@/lib/phase-metrics";
import { phaseStatusPill } from "@/lib/status-kinds";
import { cn, formatDurationMs } from "@/lib/utils";
import { ACTIVE_PHASE_STATUSES, type Experiment } from "@/types/api";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export function RunProgress({ experiment, now }: { experiment: Experiment; now?: number }) {
  // The experiment polls every few seconds; the elapsed time and percentage
  // update every second in between. Text only, so nothing moves.
  const [clock, setClock] = useState(() => Date.now());
  const ticking = now == null && experiment.phases.some((p) => ACTIVE_PHASE_STATUSES.has(p.status));
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ticking]);
  const phases = [...experiment.phases].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const index = phases.findIndex((p) => ACTIVE_PHASE_STATUSES.has(p.status));
  const current = index >= 0 ? phases[index] : undefined;
  if (!current) return null;
  const progress = displayProgress(current, now ?? Math.max(clock, Date.now()));
  const pct = progress?.fraction != null ? Math.round(progress.fraction * 100) : null;
  const base = baselinePhase(phases);

  return (
    <section
      aria-label="Run progress"
      className="grid gap-3 rounded-lg border border-border bg-card p-4"
    >
      <ol aria-label="Phases in run order" className="flex items-center gap-[3px]">
        {phases.map((p) => (
          <li key={p.id} className="flex min-w-0 flex-1">
            <PhaseHoverCard
              experimentId={experiment.id}
              phaseId={p.id}
              phase={p.name}
              statusHint={p.status}
              fallbackSummary={p}
              baselinePhase={base}
            >
              <Link
                to="/phases/$phaseId"
                params={{ phaseId: p.id }}
                className="flex min-w-0 flex-1 rounded-sm"
              >
                <PhasePill name={p.name} status={p.status} style={{ width: "100%" }} />
              </Link>
            </PhaseHoverCard>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <StatusPill {...phaseStatusPill(current.status)} />
        <span>
          Phase {index + 1} of {phases.length} ·{" "}
          <span className="font-mono [overflow-wrap:anywhere]">{current.name}</span>
        </span>
        {progress ? (
          <span className="tabular-nums text-muted-foreground">
            {formatDurationMs(progress.elapsedMs)}
            {progress.plannedMs != null ? ` / ${formatDurationMs(progress.plannedMs)}` : ""}
            {pct != null ? ` · ${pct}%` : ""}
            <AcceleratedTag phaseId={current.id} />
          </span>
        ) : null}
      </div>
      {pct != null ? (
        <progress
          aria-label={`${current.name} progress`}
          value={pct}
          max={100}
          className={cn(
            "block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted",
            "[&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full",
            current.status === "paused"
              ? "[&::-moz-progress-bar]:bg-status-degraded [&::-webkit-progress-value]:bg-status-degraded"
              : "[&::-moz-progress-bar]:bg-primary [&::-webkit-progress-value]:bg-primary",
          )}
        />
      ) : null}
    </section>
  );
}
