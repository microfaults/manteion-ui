import { ServiceRow } from "@/components/experiments/service-row";
import { PageHeader } from "@/components/layout/topbar";
import { GrafanaButton } from "@/components/observability/grafana-button";
import { MetricRangeSelector } from "@/components/observability/metric-range-selector";
import { PrometheusErrorBanner } from "@/components/observability/prometheus-error-banner";
import { SparklineTile } from "@/components/sparkline-tile";
import { StatCard } from "@/components/stat-card";
import { StatusPill } from "@/components/status-pill";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Link as RouterLink } from "@/components/ui/link";
import { Skeleton } from "@/components/ui/skeleton";
import { experimentsApi, faultsApi, rulesApi, servicesApi } from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { IS_MOCK } from "@/lib/env";
import { ENV_NAME } from "@/lib/environment";
import { bucketFaultRules, faultBucketsLabel } from "@/lib/fault-categorize";
import { type GrafanaMetric, grafanaBaseUrl, grafanaDashboardUrl } from "@/lib/grafana";
import {
  type TimeSeriesPoint,
  fetchDashboardPrometheusBundle,
  fetchServiceNamesFromMetrics,
} from "@/lib/prometheus";
import { specLookup } from "@/lib/rule-target";
import { type ServiceHealth, summarizeServiceHealth } from "@/lib/service-health";
import { buildServicesPanelRows, formatVersion } from "@/lib/service-panel";
import { experimentStatusPill } from "@/lib/status-kinds";
import {
  formatDurationMs,
  formatLatencyMs,
  formatPercent,
  formatRelative,
  plural,
} from "@/lib/utils";
import {
  ACTIVE_PHASE_STATUSES,
  type Experiment,
  type ExperimentStatus,
  TERMINAL_PHASE_STATUSES,
} from "@/types/api";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
});

function DashboardPage() {
  const [chartRangeMin, setChartRangeMin] = useState<5 | 15 | 30 | 60>(30);
  const [chartsLive, setChartsLive] = useState(false);

  const rules = useQuery({
    queryKey: ["rules"],
    queryFn: rulesApi.listRules,
    retry: false,
  });
  const instances = useQuery({
    queryKey: ["sdk-instances"],
    queryFn: servicesApi.listSDKInstances,
    retry: false,
  });
  const faultSpecs = useQuery({
    queryKey: ["fault-specs"],
    queryFn: faultsApi.listFaultSpecs,
    staleTime: 60_000,
    retry: false,
  });
  const experiments = useQuery({
    queryKey: ["experiments"],
    queryFn: experimentsApi.listExperimentsLenient,
    retry: false,
  });
  const servicesFromMetrics = useQuery({
    queryKey: ["metrics", "service-names"],
    queryFn: ({ signal }) => fetchServiceNamesFromMetrics(signal),
    /** Merge with SDK list so traffic-only services (e.g. currencyservice) appear after shop use. */
    enabled: !instances.isLoading,
    refetchInterval: 30_000,
    retry: false,
  });

  /** Single bundle avoids nine parallel queries each hitting refetchInterval → React Query abort → "(canceled)". */
  const metricRefreshMs = chartsLive ? 8_000 : 12_000;
  const dashboardMetrics = useQuery({
    queryKey: ["metrics", "dashboard-bundle", chartRangeMin],
    queryFn: ({ signal }) => fetchDashboardPrometheusBundle(chartRangeMin, signal),
    refetchInterval: metricRefreshMs,
    staleTime: chartsLive ? 4_000 : 8_000,
    placeholderData: keepPreviousData,
    retry: false,
  });

  const serviceHealth = useMemo(
    () => summarizeServiceHealth(instances.data ?? []),
    [instances.data],
  );
  const specsById = useMemo(() => specLookup(faultSpecs.data), [faultSpecs.data]);

  const enabledRulesList = useMemo(() => rules.data?.filter((r) => r.enabled) ?? [], [rules.data]);
  const activeFaults = enabledRulesList.length;
  const faultBuckets = useMemo(
    () => bucketFaultRules(enabledRulesList, specsById),
    [enabledRulesList, specsById],
  );

  const runningExps = experiments.data?.filter((e) => e.status === "running") ?? [];
  const plannedExps = experiments.data?.filter((e) => e.status === "planned") ?? [];
  const activeExperiments = runningExps.length;
  const queuedExperiments = plannedExps.length;
  const runningNames =
    runningExps.length > 0 ? runningExps.map((e) => e.name).join(" · ") : "none running";
  const nextQueued = plannedExps[0]?.name;

  const grafanaBase = grafanaBaseUrl();

  const servicesPanel = useMemo(
    () =>
      buildServicesPanelRows(
        instances.data,
        servicesFromMetrics.data,
        dashboardMetrics.data?.perServiceCallRate,
        {
          /* isLoading stays true during background refetch; isPending is only before first successful data. */
          ratesLoading: dashboardMetrics.isPending,
          ratesError: dashboardMetrics.isError,
        },
      ),
    [
      instances.data,
      servicesFromMetrics.data,
      dashboardMetrics.data?.perServiceCallRate,
      dashboardMetrics.isPending,
      dashboardMetrics.isError,
    ],
  );

  const rangeLabel = `last ${chartRangeMin === 60 ? "1h" : `${chartRangeMin}m`}`;
  const recentRows = useMemo(
    () => (experiments.data ?? []).slice(0, 8).map(toRecentRow),
    [experiments.data],
  );
  const bundle = dashboardMetrics.data;

  return (
    <>
      <PageHeader title="Dashboard" />

      <div className="relative flex-1 overflow-y-auto px-6 py-6">
        <p className="-mt-2 mb-6 max-w-2xl text-sm text-muted-foreground">
          Platform health at a glance — services, active experiments, active faults.
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <StatCard
            label="Failing services"
            simulated={IS_MOCK}
            value={serviceHealth.failing}
            footer={serviceHealthFooter(
              instances.isLoading,
              instances.isError,
              instances.data?.length ?? 0,
              serviceHealth,
            )}
          />
          <StatCard
            label="Active experiments"
            simulated={IS_MOCK}
            value={activeExperiments}
            footer={experiments.data ? runningNames : "—"}
          />
          <StatCard
            label="Experiments queued"
            simulated={IS_MOCK}
            value={queuedExperiments}
            footer={nextQueued ? `next: ${nextQueued}` : "—"}
          />
          <StatCard
            label="Active faults"
            simulated={IS_MOCK}
            value={activeFaults}
            footer={faultBucketsLabel(faultBuckets)}
          />
        </div>

        <section className="mt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-heading">{IS_MOCK ? "Observability" : "Live observability"}</h2>
              <p className="text-small text-muted-foreground">
                {IS_MOCK ? `${ENV_NAME} namespace` : `Prometheus · ${ENV_NAME} namespace`}
              </p>
            </div>
            <MetricRangeSelector
              value={chartRangeMin === 60 ? "1h" : `${chartRangeMin}m`}
              options={RANGE_OPTIONS}
              live={chartsLive}
              showLive={!IS_MOCK}
              onChange={(token) => {
                setChartRangeMin(RANGE_MIN_BY_TOKEN[token] ?? 30);
                setChartsLive(false);
              }}
              onLive={() => setChartsLive((v) => !v)}
            />
          </div>
          {!IS_MOCK && dashboardMetrics.isError ? (
            <div className="mt-3">
              <PrometheusErrorBanner
                message={`Prometheus unreachable or query failed: ${prometheusErrorMessage(
                  dashboardMetrics.error,
                )}. Ensure the port-forward below is running and VITE_PROMETHEUS_URL points at your dev proxy (e.g. http://localhost:5173/prometheus).`}
                hint="kubectl port-forward svc/prometheus 9091:9090"
              />
            </div>
          ) : null}
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {(
              [
                {
                  label: "Request rate",
                  metric: "requests-sec",
                  value: bundle?.requestRate,
                  range: bundle?.requestRateRange,
                  render: (v: number) => ({ value: formatPlatformRate(v), unit: "req/s" }),
                  series: 1,
                  footer: `platform total · ${rangeLabel}`,
                },
                {
                  label: "p99 latency",
                  metric: "p99-latency",
                  value: bundle?.p99Latency,
                  range: bundle?.p99LatencyRange,
                  render: (v: number) => formatLatencyMs(v),
                  series: 2,
                  footer: `checkout workflow · ${rangeLabel}`,
                },
                {
                  label: "Error rate",
                  metric: "error-rate",
                  value: bundle?.errorRate,
                  range: bundle?.errorRateRange,
                  render: (v: number) => ({ value: formatPercent(v) }),
                  series: 4,
                  footer: `platform total · ${rangeLabel}`,
                },
                {
                  label: "Cache-box hit rate",
                  metric: "cache-hit-rate",
                  value: bundle?.cacheHitRate,
                  range: bundle?.cacheHitRateRange,
                  render: (v: number) => ({ value: formatPercent(v) }),
                  series: 1,
                  footer: `all services · ${rangeLabel}`,
                },
              ] as const satisfies readonly TileSpec[]
            ).map((t) => {
              const has = t.value != null && Number.isFinite(t.value);
              const shown: { value: string; unit?: string } | undefined = has
                ? t.render(t.value as number)
                : undefined;
              const href = grafanaBase ? grafanaDashboardUrl(grafanaBase, t.metric) : undefined;
              return (
                <SparklineTile
                  key={t.metric}
                  label={t.label}
                  value={shown?.value}
                  unit={shown?.unit}
                  data={trendValues(t.range)}
                  series={t.series}
                  footer={t.footer}
                  loading={dashboardMetrics.isPending}
                  empty={!dashboardMetrics.isPending && !has}
                  simulated={IS_MOCK}
                  action={href ? <GrafanaButton href={href} /> : null}
                />
              );
            })}
          </div>
        </section>

        {/* Side by side only from 1760px: the recent-experiments table needs
            about 880px for all seven columns, Status included. */}
        <div className="mt-6 grid grid-cols-1 gap-4 min-[1760px]:grid-cols-3">
          <section aria-labelledby="recent-experiments" className="min-w-0 min-[1760px]:col-span-2">
            <div className="mb-3 flex items-center gap-2">
              <h2 id="recent-experiments" className="text-heading">
                Recent experiments
              </h2>
              {IS_MOCK ? <Badge variant="simulated" /> : null}
              <RouterLink variant="standalone" arrow to="/experiments" className="ml-auto">
                View all
              </RouterLink>
            </div>
            <DataTable
              caption="Recent experiments"
              columns={RECENT_COLUMNS}
              rows={recentRows}
              loading={experiments.isLoading}
              skeletonRows={3}
              empty={
                experiments.isError ? (
                  <EmptyState
                    kind="error"
                    compact
                    title="Couldn't load experiments"
                    description={experimentsLoadErrorMessage(experiments.error)}
                  />
                ) : (
                  <EmptyState compact title="No experiments yet." />
                )
              }
            />
          </section>

          <Card className="min-w-0">
            <CardHeader className="gap-1">
              <div className="flex items-center gap-2">
                <CardTitle className="text-heading">Services</CardTitle>
                <span className="text-small text-muted-foreground">
                  {plural(servicesPanel.total, "service")}
                </span>
                {IS_MOCK ? <Badge variant="simulated" /> : null}
                <RouterLink variant="standalone" arrow to="/services" className="ml-auto">
                  View all
                </RouterLink>
              </div>
              {IS_MOCK ? null : (
                <p className="text-xs text-muted-foreground">
                  SDK registrations from manteion (grouped by service), plus any other{" "}
                  <code className="font-mono">service_name</code> seen in Prometheus{" "}
                  <code className="font-mono">calls_total</code> (traffic-only rows show as unknown
                  until they register).
                </p>
              )}
            </CardHeader>
            <CardContent className="relative max-h-[28rem] space-y-0 overflow-y-auto px-3 pr-1">
              {instances.isLoading ||
              (servicesPanel.rows.length === 0 && servicesFromMetrics.isLoading) ? (
                <ul aria-busy="true" aria-label="Loading services">
                  {[0, 1, 2, 3].map((i) => (
                    <li key={i} className="flex items-center gap-3 px-3 py-3">
                      <Skeleton width={14} height={14} />
                      <Skeleton width={`${50 + ((i * 13) % 30)}%`} height={12} />
                    </li>
                  ))}
                </ul>
              ) : null}
              {servicesPanel.rows.length > 0 ? (
                <ul aria-label="Services">
                  {servicesPanel.rows.map((row) => (
                    <li key={row.key}>
                      <ServiceRow
                        name={row.name}
                        status={row.dotStatus}
                        hint={row.hint}
                        subtitle={
                          row.source === "sdk"
                            ? `${row.instanceCount > 1 ? `${row.instanceCount} pods · ` : ""}${
                                row.version === "mixed"
                                  ? "mixed versions"
                                  : row.version
                                    ? formatVersion(row.version)
                                    : "v?"
                              }`
                            : "Prometheus traffic only (no SDK registration)"
                        }
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
              {servicesPanel.rows.length === 0 &&
              !instances.isLoading &&
              !servicesFromMetrics.isLoading ? (
                <p className="text-xs text-muted-foreground">
                  {instances.isError
                    ? "Could not reach manteion — check VITE_MANTEION_URL and that manteion-go is running."
                    : "No services yet. Run shop traffic for Prometheus calls_total, or register SDK instances from instrumented services."}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

/** The ranges the metrics bundle has queries for (no 6h). */
const RANGE_OPTIONS = ["5m", "15m", "30m", "1h"] as const;

interface TileSpec {
  label: string;
  metric: GrafanaMetric;
  value: number | undefined;
  range: TimeSeriesPoint[] | undefined;
  render: (v: number) => { value: string; unit?: string };
  series: 1 | 2 | 4;
  footer: string;
}

function trendValues(range: TimeSeriesPoint[] | undefined): number[] {
  return (range ?? []).map((p) => p.value);
}

/** Range tokens rendered by MetricRangeSelector → minutes for the metrics bundle. */
const RANGE_MIN_BY_TOKEN: Record<string, 5 | 15 | 30 | 60> = {
  "5m": 5,
  "15m": 15,
  "30m": 30,
  "1h": 60,
};

function serviceHealthFooter(
  loading: boolean,
  error: boolean,
  registrations: number,
  health: ServiceHealth,
): string {
  if (loading) return "Loading SDK instances…";
  if (error) return "Could not load /api/v1/sdk/instances";
  if (!registrations) return "No SDK registrations yet";
  const parts = [`${health.healthy} healthy`, `${health.degraded} degraded`];
  if (health.unknown) parts.push(`${health.unknown} unknown`);
  return `${parts.join(" · ")} of ${health.services} services`;
}

interface RecentRow {
  id: string;
  name: string;
  workflows: string;
  phase: string;
  started: string;
  startedAt: number;
  duration: string;
  progress: string;
  status: ExperimentStatus;
}

function toRecentRow(e: Experiment): RecentRow {
  // The phase in flight, else the last one in plan order.
  const currentPhase =
    e.phases.find((p) => ACTIVE_PHASE_STATUSES.has(p.status)) ?? e.phases[e.phases.length - 1];
  const durationMs =
    e.started_at && e.completed_at
      ? new Date(e.completed_at).getTime() - new Date(e.started_at).getTime()
      : null;
  const done = e.phases.filter((p) => TERMINAL_PHASE_STATUSES.has(p.status)).length;
  const workflowIds = experimentsApi.workflowIdsForExperiment(e);
  return {
    id: e.id,
    name: e.name,
    workflows: workflowIds.length > 0 ? String(workflowIds.length) : "—",
    phase: currentPhase?.name ?? "—",
    started: formatRelative(e.started_at),
    startedAt: e.started_at ? Date.parse(e.started_at) : 0,
    duration: formatDurationMs(durationMs),
    progress: e.phases.length ? `${done}/${e.phases.length}` : "—",
    status: e.status,
  };
}

const RECENT_COLUMNS: readonly DataTableColumn<RecentRow>[] = [
  {
    key: "name",
    header: "Experiment",
    render: (r) => (
      <RouterLink
        to="/experiments/$experimentId"
        params={{ experimentId: r.id }}
        className="font-medium text-foreground no-underline hover:underline"
      >
        {r.name}
      </RouterLink>
    ),
  },
  { key: "workflows", header: "Workflows", mono: true, numeric: true, hideBelow: "split" },
  {
    key: "phase",
    header: "Phase",
    mono: true,
    hideBelow: "nav",
    // A long phase name is cut, with the whole name in its title, so Status
    // always stays in view.
    render: (r) => (
      <span className="block max-w-[12rem] truncate" title={r.phase}>
        {r.phase}
      </span>
    ),
  },
  { key: "started", header: "Started", muted: true, hideBelow: "nav" },
  { key: "duration", header: "Duration", mono: true, hideBelow: "split" },
  { key: "progress", header: "Progress", mono: true, numeric: true, hideBelow: "nav" },
  {
    key: "status",
    header: "Status",
    render: (r) => <StatusPill {...experimentStatusPill(r.status)} variant="plain" />,
  },
];

function experimentsLoadErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 404) {
    return "GET /api/v1/experiments returned 404 — manteion-go running on :8080 is missing that route (rebuild/restart manteion-go from current source), or the UI proxy target is wrong.";
  }
  if (err instanceof ApiError) {
    return `Could not load experiments (HTTP ${err.status}).`;
  }
  return "Could not load experiments from manteion.";
}

/** Span-metric totals are often under 10 for manual browsing; avoid rounding
 *  away signal. The unit (req/s) is printed beside the value. */
function formatPlatformRate(r: number): string {
  if (r <= 0) return "0";
  if (r < 10) return r.toFixed(1);
  return String(Math.round(r));
}

function prometheusErrorMessage(err: unknown): string {
  // AbortSignal.timeout() throws DOMException("TimeoutError"); user cancellations
  // throw Error("AbortError"). Distinguish them so the dashboard banner is honest
  // about whether the query exceeded the budget vs. was cancelled by a re-render.
  if (err instanceof DOMException && err.name === "TimeoutError") return "request timed out";
  if (err instanceof Error && err.name === "AbortError") return "query was cancelled";
  if (err instanceof Error) return err.message;
  return String(err);
}
