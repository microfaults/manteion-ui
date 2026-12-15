/**
 * What a phase measured. Harvested results first; zeus run stats as the
 * fallback for run-only phases (captioned, so the operator knows the numbers
 * came from zeus's in-memory summary rather than manteion's tables).
 */
import { Skeleton } from "@/components/ui/skeleton";
import { isRecordedPhase } from "@/lib/api/mock-experiments";
import { SAMPLE_RECORDED_ON } from "@/lib/api/mock-fixtures";
import { IS_MOCK } from "@/lib/env";
import { type PhaseMetrics, pctDelta } from "@/lib/phase-metrics";
import { usePhaseMetrics } from "@/lib/use-phase-metrics";
import { formatCount, formatLatencyUs, formatPercent, formatRate } from "@/lib/utils";
import { ACTIVE_PHASE_STATUSES, type PhaseSummary } from "@/types/api";
import { AlertTriangle } from "lucide-react";

export const ZEUS_FALLBACK_CAPTION =
  "via zeus run stats — manteion has no harvested row for this run";

export function MetricsGrid({
  metrics,
  baselineP99Us,
  caption,
  phaseId,
}: {
  metrics: PhaseMetrics;
  baselineP99Us?: number;
  /** Prefix for the zeus caption (e.g. the workflow name). */
  caption?: string;
  /** In the mock build, tells the sample's recorded phases from generated ones. */
  phaseId?: string;
}) {
  const delta =
    metrics.p99_us != null && baselineP99Us
      ? {
          text: pctDelta(baselineP99Us, metrics.p99_us),
          faster: metrics.p99_us < baselineP99Us,
          slower: metrics.p99_us > baselineP99Us,
        }
      : undefined;
  return (
    <div className="rounded-md border border-border bg-muted/30 p-2 text-xs">
      <div className="grid grid-cols-3 gap-2">
        <Metric label="p99" value={formatLatencyUs(metrics.p99_us)} delta={delta} />
        <Metric label="Rate" value={formatRate(metrics.rps)} />
        <Metric
          label="Errors"
          value={metrics.error_rate != null ? formatPercent(metrics.error_rate * 100) : "—"}
        />
      </div>
      {metrics.dropped_iterations ? (
        <p className="mt-1.5 flex items-start gap-1 text-[10px] text-status-degraded">
          <AlertTriangle className="mt-px size-3 shrink-0" aria-hidden />
          <span>
            {formatCount(metrics.dropped_iterations)} iterations dropped — the VUs could not sustain
            the offered rate, so the load ran below plan. Add VUs or lower the rate.
          </span>
        </p>
      ) : null}
      {IS_MOCK ? <ProvenanceTag provenance={phaseProvenance(phaseId)} /> : null}
      {metrics.source === "zeus" ? (
        <div className="mt-1.5 text-[10px] text-muted-foreground">
          {caption ? `${caption} · ` : ""}
          {ZEUS_FALLBACK_CAPTION}
        </div>
      ) : null}
    </div>
  );
}

/** MetricsGrid's shape while a phase's results load: the same box and
 *  columns, so nothing jumps when the numbers arrive. */
export function MetricsGridSkeleton() {
  return (
    <div aria-busy="true" className="rounded-md border border-border bg-muted/30 p-2 text-xs">
      <div className="grid grid-cols-3 gap-2">
        {["p99", "rate", "errors"].map((k) => (
          <div key={k} className="grid gap-1 py-0.5">
            <Skeleton width={32} height={10} />
            <Skeleton width={64} height={16} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Mock build only: where a phase's stored numbers came from. The sample's
 *  phases replay the real run when it ran unmodified to its end; everything
 *  else is generated in the browser. */
export function phaseProvenance(phaseId?: string): "recorded" | "synthetic" {
  return phaseId != null && isRecordedPhase(phaseId) ? "recorded" : "synthetic";
}

/** Mock build only: provenance of a number aggregated over several phases,
 *  recorded only when every contributing phase has recorded results. */
export function phasesProvenance(phaseIds: readonly string[]): "recorded" | "synthetic" {
  return phaseIds.length > 0 && phaseIds.every((id) => phaseProvenance(id) === "recorded")
    ? "recorded"
    : "synthetic";
}

function ProvenanceTag({ provenance }: { provenance: "recorded" | "synthetic" }) {
  const recorded = provenance === "recorded";
  return (
    <span
      className="mt-1.5 inline-block rounded border border-border px-1 py-px text-[10px] text-muted-foreground"
      title={
        recorded
          ? `Measured on the real testbed on ${SAMPLE_RECORDED_ON} (experiment exp12-dose), replayed here`
          : "Generated in your browser; no load ran"
      }
    >
      {provenance}
    </span>
  );
}

function Metric({
  label,
  value,
  delta,
}: {
  label: string;
  value: string;
  delta?: { text: string; faster: boolean; slower: boolean };
}) {
  return (
    <div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
      <div className="font-mono font-medium">{value}</div>
      {delta?.text ? (
        <div
          className={
            delta.faster
              ? "text-[10px] text-status-healthy"
              : delta.slower
                ? "text-[10px] text-status-down"
                : "text-[10px] text-muted-foreground"
          }
        >
          {delta.text}
        </div>
      ) : null}
    </div>
  );
}

/** Results block for one phase row: fetches on its own, renders by status. */
export function PhaseRowResults({
  experimentId,
  phase,
  baselineP99Us,
}: {
  experimentId: string;
  phase: PhaseSummary;
  baselineP99Us?: number;
}) {
  const state = usePhaseMetrics(experimentId, phase);
  if (phase.status === "pending") return null;
  if (ACTIVE_PHASE_STATUSES.has(phase.status)) {
    return (
      <p className="text-xs italic text-muted-foreground">
        Metrics land when the phase completes — zeus reports only a final summary.
      </p>
    );
  }
  if (phase.status === "skipped") {
    return <p className="text-xs italic text-muted-foreground">Skipped — nothing measured.</p>;
  }
  if (state.isLoading) return <MetricsGridSkeleton />;
  if (state.metrics) {
    const caption = phase.workflows.length === 1 ? phase.workflows[0]?.workflow_id : undefined;
    return (
      <MetricsGrid
        metrics={state.metrics}
        baselineP99Us={baselineP99Us}
        caption={caption}
        phaseId={phase.id}
      />
    );
  }
  const drove = phase.workflows.some((w) => w.zeus_run_id || w.zeus_attack_id);
  return (
    <p className="text-xs italic text-muted-foreground">
      {drove
        ? "No results — nothing was harvested and zeus has no stats for this run (zeus may have restarted)."
        : "No load ran — the phase ended before zeus started any run or attack."}
    </p>
  );
}
