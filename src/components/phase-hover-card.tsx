import { displayProgress } from "@/components/experiments/accelerated-tag";
import { MetricsGrid } from "@/components/experiments/phase-row-results";
import { StatusPill } from "@/components/status-pill";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { TextLink } from "@/components/ui/link";
import { experimentsApi } from "@/lib/api";
import type { PhaseMetrics } from "@/lib/phase-metrics";
import { phaseStatusPill } from "@/lib/status-kinds";
import { useFinalRefetch } from "@/lib/use-final-refetch";
import { usePhaseMetrics } from "@/lib/use-phase-metrics";
import { formatDurationMs } from "@/lib/utils";
import {
  ACTIVE_PHASE_STATUSES,
  type PhaseName,
  type PhaseStatus,
  type PhaseSummary,
} from "@/types/api";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

interface PhaseHoverCardProps {
  experimentId: string;
  /** Phase row id — phases are fetched by id (names are only unique per experiment). */
  phaseId: string;
  /** Free-form display name (e.g. "isolation-productcatalog"). */
  phase: PhaseName;
  statusHint: PhaseStatus;
  /** Optional inline summary so the card renders immediately without waiting for fetch. */
  fallbackSummary?: PhaseSummary;
  /** The experiment's baseline phase — its p99 anchors the delta line. */
  baselinePhase?: PhaseSummary;
  /** Open the card immediately (tests / debugging). */
  defaultOpen?: boolean;
  children: ReactNode;
}

/**
 * Fetches the phase summary only while the card is open. Experiment lists
 * render one pill per phase — an always-enabled query here meant N eager
 * requests on mount plus 2s polling for every running phase, hovered or not.
 */
export function PhaseHoverCard({
  experimentId,
  phaseId,
  phase,
  statusHint,
  fallbackSummary,
  baselinePhase,
  defaultOpen = false,
  children,
}: PhaseHoverCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const isLive = ACTIVE_PHASE_STATUSES.has(statusHint);

  // Polling stops when the phase ends; fetch its final state (and so its results) once more.
  useFinalRefetch(["phase", experimentId, phaseId], isLive);
  const query = useQuery({
    queryKey: ["phase", experimentId, phaseId],
    queryFn: () => experimentsApi.getPhaseStatus(experimentId, phaseId),
    enabled: open,
    staleTime: isLive ? 2_000 : 30_000,
    refetchInterval: open && isLive ? 2_000 : false,
    retry: false,
    // Shown while the real phase loads; never persisted as if it were fetched.
    placeholderData: fallbackSummary,
  });

  const summary = query.data ?? fallbackSummary;
  // Terminal phases fetch their results (zeus fallback) only while the card is open.
  const own = usePhaseMetrics(experimentId, summary, open);
  const base = usePhaseMetrics(experimentId, baselinePhase, open && baselinePhase?.id !== phaseId);
  const metrics = own.metrics;
  const baselineP99Us = baselinePhase?.id === phaseId ? undefined : base.metrics?.p99_us;

  return (
    <HoverCard open={open} onOpenChange={setOpen}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent className="w-[300px]">
        <PhaseSummaryContent
          experimentId={experimentId}
          phase={phase}
          status={summary?.status ?? statusHint}
          summary={summary}
          metrics={metrics}
          baselineP99Us={baselineP99Us}
        />
      </HoverCardContent>
    </HoverCard>
  );
}

const SECTION = "mt-2 grid gap-1 border-t border-border pt-2";
const SECTION_LABEL = "font-mono text-mono-label uppercase text-muted-foreground";

/** Presentational body of the hover card — pure render of a PhaseSummary
 *  plus optional derived metrics (the backend keeps results off the phase). */
export function PhaseSummaryContent({
  experimentId,
  phase,
  status,
  summary,
  metrics,
  baselineP99Us,
}: {
  experimentId: string;
  phase: PhaseName;
  status: PhaseStatus;
  summary?: PhaseSummary;
  metrics?: PhaseMetrics;
  baselineP99Us?: number;
}) {
  const progress = summary ? displayProgress(summary) : null;
  const inFlight = ACTIVE_PHASE_STATUSES.has(status);

  return (
    <>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0 truncate font-mono text-mono-value font-medium">{phase}</div>
        <StatusPill {...phaseStatusPill(status)} />
      </div>

      {metrics ? (
        <MetricsGrid metrics={metrics} baselineP99Us={baselineP99Us} phaseId={summary?.id} />
      ) : status === "pending" ? (
        <p className="text-small text-muted-foreground">Not run yet.</p>
      ) : null}

      {status === "failed" && summary?.failure_reason ? (
        <p className="mt-2 text-small text-status-down">{summary.failure_reason}</p>
      ) : null}

      {summary?.rule_ids.length ? (
        <div className={SECTION}>
          <div className={SECTION_LABEL}>Rules applied</div>
          <ul className="flex flex-wrap gap-1">
            {summary.rule_ids.map((id) => (
              <li key={id} className="font-mono text-mono-value text-mono">
                {id}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {summary?.frozen_services.length ? (
        <div className={SECTION}>
          <div className={SECTION_LABEL}>Frozen services</div>
          <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-1 text-small">
            {summary.frozen_services.map((fs) => (
              <div key={fs.service} className="contents">
                <dt className="text-muted-foreground">{fs.mode}</dt>
                <dd className="text-right font-mono text-mono">{fs.service}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {progress ? (
        <dl className={`${SECTION} grid-cols-[max-content_minmax(0,1fr)] gap-x-3 text-small`}>
          <dt className="text-muted-foreground">{inFlight ? "Elapsed" : "Duration"}</dt>
          <dd className="text-right font-mono text-mono">
            {formatDurationMs(progress.elapsedMs)}
            {inFlight && progress.plannedMs != null
              ? ` / ${formatDurationMs(progress.plannedMs)}`
              : ""}
          </dd>
        </dl>
      ) : null}

      <div className="mt-2 flex justify-end border-t border-border pt-2">
        <TextLink variant="standalone" arrow href={`/experiments/${experimentId}`}>
          Open experiment
        </TextLink>
      </div>
    </>
  );
}
