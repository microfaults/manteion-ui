/**
 * A run's Observability tab. Operator builds with VITE_GRAFANA_URL keep the
 * four Grafana panels. Everywhere else (every mock build included) the tab
 * draws the phases' own figures: one value per finished phase, placed at the
 * middle of its window on the planned timeline, with a band per phase. Phases
 * report one summary each, so no per-interval series exists to draw.
 */
import {
  type ChartSeries,
  type PhaseBand,
  TimeSeriesChart,
} from "@/components/charts/time-series-chart";
import { phasesProvenance } from "@/components/experiments/phase-row-results";
import { GrafanaPanel } from "@/components/observability/grafana-panel";
import { EmptyState } from "@/components/ui/empty-state";
import { describeApiError } from "@/lib/api-errors";
import { SAMPLE_RECORDED_ON } from "@/lib/api/mock-fixtures";
import { IS_MOCK } from "@/lib/env";
import {
  type GrafanaMetric,
  grafanaBaseUrl,
  grafanaDashboardUrl,
  grafanaEmbedAllowed,
  grafanaPanelSrc,
} from "@/lib/grafana";
import type { PhaseMetrics } from "@/lib/phase-metrics";
import { type PhaseSample, runSeries } from "@/lib/run-series";
import { usePhasesMetrics } from "@/lib/use-phase-metrics";
import { formatPercent, formatRelative } from "@/lib/utils";
import type { Experiment } from "@/types/api";

const GRAFANA_PANELS: readonly (readonly [string, GrafanaMetric])[] = [
  ["Requests / sec", "requests-sec"],
  ["p99 latency", "p99-latency"],
  ["Error rate", "error-rate"],
  ["Cache-box hit rate", "cache-hit-rate"],
];

export function ExperimentObservability({ experiment }: { experiment: Experiment }) {
  const base = grafanaBaseUrl();
  if (base) return <GrafanaObservability experiment={experiment} base={base} />;
  return <PhaseCharts experiment={experiment} />;
}

function GrafanaObservability({ experiment: exp, base }: { experiment: Experiment; base: string }) {
  const embed = grafanaEmbedAllowed();
  const window = exp.started_at ? { from: exp.started_at, to: exp.completed_at } : undefined;
  const windowLabel = exp.started_at
    ? `${formatRelative(exp.started_at)} → ${exp.completed_at ? formatRelative(exp.completed_at) : "now"}`
    : "not started";
  return (
    <section aria-label="Observability" className="grid gap-4 md:grid-cols-2">
      {GRAFANA_PANELS.map(([title, metric]) => (
        <GrafanaPanel
          key={metric}
          title={title}
          window={windowLabel}
          src={window ? grafanaPanelSrc(base, metric, window, embed) : undefined}
          grafanaUrl={grafanaDashboardUrl(base, metric, window)}
          height={220}
        />
      ))}
    </section>
  );
}

const oneDecimal = (v: number) => v.toFixed(1);
// The chart adds the % sign once, through its unit.
const percent = (v: number) => formatPercent(v).replace("%", "");

interface ChartSpec {
  title: string;
  unit: string;
  format: (v: number) => string;
  series: readonly {
    name: string;
    color: 1 | 2 | 4 | 6;
    pick: (s: PhaseSample) => number | undefined;
  }[];
  wide?: boolean;
}

const CHARTS: readonly ChartSpec[] = [
  {
    title: "Latency",
    unit: "ms",
    format: oneDecimal,
    wide: true,
    series: [
      { name: "p95", color: 2, pick: (s) => s.p95Ms },
      { name: "p50", color: 6, pick: (s) => s.p50Ms },
    ],
  },
  {
    title: "Request rate",
    unit: "req/s",
    format: oneDecimal,
    series: [{ name: "requests", color: 1, pick: (s) => s.rps }],
  },
  {
    title: "Error rate",
    unit: "%",
    format: percent,
    series: [{ name: "errors", color: 4, pick: (s) => s.errorPct }],
  },
];

function PhaseCharts({ experiment: exp }: { experiment: Experiment }) {
  const states = usePhasesMetrics(exp.id, exp.phases);
  const metrics = new Map<string, PhaseMetrics>();
  for (const [id, state] of states) if (state.metrics) metrics.set(id, state.metrics);
  const { windows, samples } = runSeries(exp.phases, metrics);
  const all = [...states.values()];
  const loading = all.some((st) => st.isLoading);
  const failed = all.filter((st) => st.error != null && !st.metrics);

  const bands: PhaseBand[] = windows.map((w) => ({
    from: w.from,
    to: w.to,
    label: w.name,
    ...(w.fault ? { kind: "fault" as const } : {}),
  }));

  if (!samples.length) {
    // No finished phase: nothing to measure yet.
    if (states.size === 0) {
      return (
        <section aria-label="Observability">
          <EmptyState
            kind="no-data"
            compact
            title="No completed phases yet"
            description="Charts appear as each phase finishes."
            className="rounded-lg border border-border bg-card"
          />
        </section>
      );
    }
    // Finished phases whose results are still on their way.
    if (loading) {
      return (
        <section aria-label="Observability" aria-busy="true" className="grid gap-4 lg:grid-cols-2">
          {CHARTS.map((c) => (
            <TimeSeriesChart
              key={c.title}
              title={c.title}
              series={[]}
              loading
              className={c.wide ? "lg:col-span-2" : undefined}
            />
          ))}
        </section>
      );
    }
    if (failed.length) {
      return (
        <section aria-label="Observability">
          <EmptyState
            kind="error"
            compact
            title="Couldn't load phase results"
            description={describeApiError(failed[0]?.error)}
            className="rounded-lg border border-border bg-card"
          />
        </section>
      );
    }
    return (
      <section aria-label="Observability">
        <EmptyState
          kind="no-data"
          compact
          title="No measured phases yet"
          description="The finished phases have no results: no load ran, or nothing was kept."
          className="rounded-lg border border-border bg-card"
        />
      </section>
    );
  }

  // Recorded figures carry their date; anything generated is marked simulated.
  const recorded = IS_MOCK && phasesProvenance(samples.map((s) => s.phaseId)) === "recorded";
  const simulated = IS_MOCK && !recorded;

  return (
    <section aria-label="Observability" className="grid gap-4 lg:grid-cols-2">
      {failed.length ? (
        <p role="alert" className="text-small text-destructive lg:col-span-2">
          {`Couldn't load results for ${failed.length === 1 ? "1 phase" : `${failed.length} phases`}; the charts show the others.`}
        </p>
      ) : null}
      {CHARTS.map((c) => {
        const usable = samples.filter((s) => c.series.every((x) => x.pick(s) != null));
        const series: ChartSeries[] = c.series.map((x) => ({
          name: x.name,
          color: x.color,
          data: usable.map((s) => [s.t, x.pick(s) as number] as const),
        }));
        return (
          <TimeSeriesChart
            key={c.title}
            title={c.title}
            subtitle={`${c.unit} · per phase${recorded ? ` · recorded on ${SAMPLE_RECORDED_ON}` : ""}`}
            series={series}
            bands={bands}
            unit={c.unit}
            format={c.format}
            simulated={simulated}
            empty={usable.length ? false : "No measured value"}
            emptyDescription="No finished phase reported this."
            className={c.wide ? "lg:col-span-2" : undefined}
          />
        );
      })}
    </section>
  );
}
