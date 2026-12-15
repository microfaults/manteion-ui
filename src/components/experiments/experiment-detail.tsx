/**
 * Experiment detail (artboard `Main`): the page header with the lifecycle
 * actions and the Overview / Phases / Observability tabs in its tab band,
 * then the selected view. Overview leads with where a running experiment is
 * (RunProgress) and, for the demo's sample, the recorded comparison; then the
 * summary, the stat tiles and the Plan and Results cards. Polls every 5 s
 * while running — the cadence expctl uses in production — and every second in
 * the mock build, whose phases last 8 s.
 */

import { ExperimentActions } from "@/components/experiments/experiment-actions";
import { ExperimentObservability } from "@/components/experiments/experiment-observability";
import { phasesProvenance } from "@/components/experiments/phase-row-results";
import { type PhaseAction, PhaseTimeline } from "@/components/experiments/phase-timeline";
import { RunProgress } from "@/components/experiments/run-progress";
import { SampleRunPanel } from "@/components/experiments/sample-run-panel";
import { PageHeader } from "@/components/layout/topbar";
import { StatCard } from "@/components/stat-card";
import { StatusPill } from "@/components/status-pill";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { TabsContent, TabsRoot, TabsUnderlineList } from "@/components/ui/tabs";
import { experimentsApi, phasesApi, rulesApi, workflowsApi } from "@/lib/api";
import { describeApiError } from "@/lib/api-errors";
import { SAMPLE_EXPERIMENT_ID } from "@/lib/api/mock-fixtures";
import { IS_MOCK } from "@/lib/env";
import type { RuleRef } from "@/lib/experiment-draft";
import { experimentStatusPill, phaseStatusPill } from "@/lib/status-kinds";
import {
  formatDurationMs,
  formatInteger,
  formatLatencyMs,
  formatLatencyUs,
  formatPercent,
  formatRelative,
} from "@/lib/utils";
import {
  ACTIVE_PHASE_STATUSES,
  type Experiment,
  type PhaseSummary,
  TERMINAL_PHASE_STATUSES,
} from "@/types/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useMemo, useRef, useState } from "react";

const runningPollMs = () => (IS_MOCK ? 1_000 : 5_000);

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "phases", label: "Phases" },
  { value: "observability", label: "Observability" },
];

interface ExperimentDetailProps {
  experimentId: string;
  onDeleted: () => void;
  /** Clock override for deterministic progress (tests). */
  now?: number;
}

export function ExperimentDetail({ experimentId, onDeleted, now }: ExperimentDetailProps) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("overview");
  const bodyRef = useRef<HTMLDivElement>(null);
  // Each view opens at its top, not at the scroll position of the last one.
  const selectTab = (next: string) => {
    setTab(next);
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  };
  const [actionError, setActionError] = useState<string | null>(null);

  const experiment = useQuery({
    queryKey: ["experiment", experimentId],
    queryFn: () => experimentsApi.getExperiment(experimentId),
    // The mock engine moves a phase on every 8 s, so a demo run polls each
    // second to show the next phase on time; a real run keeps 5 s.
    refetchInterval: (q) => (q.state.data?.status === "running" ? runningPollMs() : false),
    retry: false,
  });
  const exp = experiment.data;
  const running = exp?.status === "running";
  const terminalCount =
    exp?.phases.filter((p) => TERMINAL_PHASE_STATUSES.has(p.status)).length ?? 0;
  const measured = terminalCount > 0;

  // Keyed by the number of terminal phases, so the rollup is fetched again
  // whenever a phase ends, including the last one (the poll stops with the
  // experiment). The previous rollup stays on screen while the new one loads.
  const results = useQuery({
    queryKey: ["experiment-results", experimentId, terminalCount],
    queryFn: () => experimentsApi.getExperimentResults(experimentId),
    enabled: measured,
    refetchInterval: running ? runningPollMs() : false,
    placeholderData: (prev, prevQuery) =>
      prevQuery?.queryKey[1] === experimentId ? prev : undefined,
    retry: false,
  });
  const rulesQuery = useQuery({
    queryKey: ["rules"],
    queryFn: rulesApi.listRules,
    staleTime: 30_000,
    retry: false,
  });
  const workflows = useQuery({
    queryKey: ["workflows"],
    queryFn: workflowsApi.listWorkflows,
    staleTime: 30_000,
    retry: false,
  });
  const ruleList = rulesQuery.data ?? [];
  const rules: RuleRef[] = useMemo(
    () =>
      (rulesQuery.data ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        service: r.service,
        enabled: r.enabled,
      })),
    [rulesQuery.data],
  );
  const workflowNames = useMemo(
    () => Object.fromEntries((workflows.data ?? []).map((w) => [w.id, w.name])),
    [workflows.data],
  );

  const phaseAction = useMutation({
    mutationFn: async ({ phase, action }: { phase: PhaseSummary; action: PhaseAction }) => {
      if (action.type === "pause") await phasesApi.pausePhase(phase.id);
      else if (action.type === "resume") await phasesApi.resumePhase(phase.id);
      else if (action.type === "stop") await phasesApi.stopPhase(phase.id, action.status);
      else await experimentsApi.startPhase(experimentId, phase.id);
    },
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ["experiment", experimentId] });
      queryClient.invalidateQueries({ queryKey: ["experiments"] });
    },
    onError: (e: unknown) => setActionError(describeApiError(e)),
  });

  const header = (meta?: ReactNode, actions?: ReactNode) => (
    <PageHeader
      title={experimentId}
      mono
      crumbs={[{ label: "Experiments", to: "/experiments" }]}
      meta={meta}
      actions={actions}
      tabs={<TabsUnderlineList label="Experiment views" tabs={TABS} />}
    />
  );

  if (experiment.isLoading || experiment.isError || !exp) {
    return (
      <TabsRoot value={tab} onValueChange={selectTab} className="flex min-h-0 flex-1 flex-col">
        {header()}
        <div ref={bodyRef} className="flex-1 overflow-y-auto px-6 py-6 max-nav:px-4">
          {experiment.isLoading ? (
            <div aria-busy="true" aria-label="Loading experiment" className="grid gap-5">
              <div className="grid gap-2">
                <Skeleton width={240} height={20} />
                <Skeleton width={360} height={12} />
              </div>
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {["phases", "requests", "errors", "p99"].map((k) => (
                  <div key={k} className="grid gap-2 rounded-lg border border-border bg-card p-4">
                    <Skeleton width={72} height={10} />
                    <Skeleton width={96} height={24} />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              kind="error"
              title="Couldn't load this experiment"
              description={describeApiError(experiment.error)}
            />
          )}
        </div>
      </TabsRoot>
    );
  }

  const done = exp.phases.filter((p) => TERMINAL_PHASE_STATUSES.has(p.status)).length;
  const current = exp.phases.find((p) => ACTIVE_PHASE_STATUSES.has(p.status));
  const rollup = results.data?.available ? results.data : undefined;
  const worstPhase = exp.phases.find((p) => p.id === rollup?.worst_p99_phase_id);
  // Only completed phases have results, so they are what the rollup sums.
  const rollupSource = IS_MOCK
    ? phasesProvenance(exp.phases.filter((p) => p.status === "completed").map((p) => p.id))
    : "harvested";
  const services = exp.targeted_services.length ? exp.targeted_services : footprint(exp, rules);
  const isSample = IS_MOCK && exp.id === SAMPLE_EXPERIMENT_ID;
  const worst = rollup?.worst_p99_us != null ? formatLatencyMs(rollup.worst_p99_us / 1000) : null;

  return (
    <TabsRoot value={tab} onValueChange={selectTab} className="flex min-h-0 flex-1 flex-col">
      {header(
        <StatusPill {...experimentStatusPill(exp.status)} />,
        <ExperimentActions experiment={exp} rules={rules} onDeleted={onDeleted} />,
      )}
      <div ref={bodyRef} className="flex-1 overflow-y-auto px-6 py-6 max-nav:px-4">
        {actionError ? <p className="mb-3 text-xs text-status-down">{actionError}</p> : null}

        {/* The grid lives on an inner div: a display utility on the panel itself
            would override the `hidden` Radix sets on an inactive panel, leaving
            an empty, focusable tabpanel in the tab order. */}
        <TabsContent value="overview" className="mt-0">
          <div className="grid gap-5">
            {running ? <RunProgress experiment={exp} now={now} /> : null}
            {isSample ? (
              <SampleRunPanel
                experiment={exp}
                rules={ruleList}
                totalRequests={rollup?.total_request_count}
              />
            ) : null}

            <div>
              <h2 className="text-heading">{exp.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {exp.description ? `${exp.description} · ` : ""}
                {exp.created_by ? `created by ${exp.created_by} · ` : ""}
                {exp.started_at ? "started " : "created "}
                <span className="tabular-nums">
                  {formatRelative(exp.started_at || exp.created_at)}
                </span>
              </p>
              {exp.hypothesis ? (
                <p className="mt-1 text-sm">
                  <span className="text-muted-foreground">Hypothesis — </span>
                  {exp.hypothesis}
                </p>
              ) : null}
              {exp.failure_reason ? (
                <p className="mt-1 text-sm text-status-down">{exp.failure_reason}</p>
              ) : null}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {services.map((s) => (
                  <span
                    key={s}
                    className="rounded-md border border-border px-1.5 py-0.5 font-mono text-xs"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatCard
                label="Phases"
                value={`${done}/${exp.phases.length}`}
                footer={
                  current
                    ? `${current.name} · ${phaseStatusPill(current.status).label}`
                    : done === exp.phases.length
                      ? "All done"
                      : "Waiting"
                }
              />
              <StatCard
                label="Requests"
                value={formatInteger(rollup?.total_request_count)}
                footer={
                  rollup ? (running ? `${rollupSource} so far` : rollupSource) : "No results yet"
                }
              />
              <StatCard
                label="Error rate"
                value={
                  rollup?.overall_error_rate != null
                    ? formatPercent(rollup.overall_error_rate * 100)
                    : "—"
                }
                footer="Overall"
              />
              <StatCard
                label="Worst p99"
                value={worst?.value ?? "—"}
                unit={worst?.unit}
                footer={rollup ? (worstPhase?.name ?? rollup.worst_p99_phase_id ?? "—") : "—"}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-border bg-card p-4 text-sm">
                <h2 className="text-sm font-semibold">Plan</h2>
                <dl className="mt-2 grid grid-cols-[8rem_1fr] gap-y-1 text-xs">
                  <dt className="text-muted-foreground">Phases</dt>
                  <dd className="font-mono">{exp.phases.map((p) => p.name).join(" → ") || "—"}</dd>
                  <dt className="text-muted-foreground">Workflows</dt>
                  <dd className="font-mono">
                    {experimentsApi
                      .workflowIdsForExperiment(exp)
                      .map((id) => workflowNames[id] ?? id)
                      .join(", ") || "—"}
                  </dd>
                  <dt className="text-muted-foreground">Duration</dt>
                  <dd className="tabular-nums">
                    {exp.started_at && exp.completed_at
                      ? formatDurationMs(Date.parse(exp.completed_at) - Date.parse(exp.started_at))
                      : exp.started_at
                        ? `${formatDurationMs((now ?? Date.now()) - Date.parse(exp.started_at))} so far`
                        : "—"}
                  </dd>
                  <dt className="text-muted-foreground">Created</dt>
                  <dd className="tabular-nums">{formatRelative(exp.created_at)}</dd>
                </dl>
              </div>
              <div className="rounded-lg border border-border bg-card p-4 text-sm">
                <h2 className="text-sm font-semibold">Results</h2>
                {rollup ? (
                  <dl className="mt-2 grid grid-cols-[8rem_1fr] gap-y-1 text-xs">
                    <dt className="text-muted-foreground">Best p99</dt>
                    <dd>
                      <span className="font-mono">{formatLatencyUs(rollup.best_p99_us)}</span> ·{" "}
                      <span className="font-mono">
                        {exp.phases.find((p) => p.id === rollup.best_p99_phase_id)?.name ??
                          rollup.best_p99_phase_id}
                      </span>
                    </dd>
                    <dt className="text-muted-foreground">Worst p99</dt>
                    <dd>
                      <span className="font-mono">{formatLatencyUs(rollup.worst_p99_us)}</span> ·{" "}
                      <span className="font-mono">
                        {worstPhase?.name ?? rollup.worst_p99_phase_id}
                      </span>
                    </dd>
                    <dt className="text-muted-foreground">Errors</dt>
                    <dd className="tabular-nums">
                      {formatInteger(rollup.total_error_count)} of{" "}
                      {formatInteger(rollup.total_request_count)}
                    </dd>
                    <dt className="text-muted-foreground">Computed</dt>
                    <dd className="tabular-nums">{formatRelative(rollup.computed_at)}</dd>
                  </dl>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {results.isError
                      ? describeApiError(results.error)
                      : "No phase has completed yet — results are harvested at phase end."}
                  </p>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="phases" className="mt-0">
          <PhaseTimeline
            experiment={exp}
            rules={rules}
            workflowNames={workflowNames}
            onPhaseAction={(phase, action) => phaseAction.mutate({ phase, action })}
            busy={phaseAction.isPending}
            now={now}
          />
        </TabsContent>

        <TabsContent value="observability" className="mt-0">
          <ExperimentObservability experiment={exp} />
        </TabsContent>
      </div>
    </TabsRoot>
  );
}

function footprint(exp: Experiment, rules: readonly RuleRef[]): string[] {
  const byId = new Map(rules.map((r) => [r.id, r.service]));
  const out = new Set<string>();
  for (const p of exp.phases) {
    for (const f of p.frozen_services) out.add(f.service);
    for (const id of p.rule_ids) {
      const s = byId.get(id);
      if (s) out.add(s);
    }
  }
  return [...out];
}
