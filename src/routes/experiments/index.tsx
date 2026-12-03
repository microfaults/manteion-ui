import { NewExperimentButton } from "@/components/experiments/new-experiment-button";
import { PageHeader } from "@/components/layout/topbar";
import { PhaseHoverCard } from "@/components/phase-hover-card";
import { PhasePill } from "@/components/phase-pill";
import { StatusPill } from "@/components/status-pill";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { experimentsApi, workflowsApi } from "@/lib/api";
import { describeApiError } from "@/lib/api-errors";
import { baselinePhase } from "@/lib/phase-metrics";
import { experimentStatusPill } from "@/lib/status-kinds";
import { cn, formatDurationMs, formatRelative } from "@/lib/utils";

import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";

/** Columns a list drops below the nav breakpoint (900px): it keeps its
 *  identifying column and its status; the rest is one tap away. */
const HIDE = "max-nav:hidden";

export const Route = createFileRoute("/experiments/")({
  component: ExperimentsPage,
});

function ExperimentsPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["experiments"],
    queryFn: experimentsApi.listExperiments,
    retry: false,
    refetchInterval: (q) => (q.state.data?.some((e) => e.status === "running") ? 5_000 : false),
  });
  const workflows = useQuery({
    queryKey: ["workflows"],
    queryFn: workflowsApi.listWorkflows,
    staleTime: 30_000,
    retry: false,
  });
  const workflowNames = useMemo(
    () => new Map((workflows.data ?? []).map((w) => [w.id, w.name])),
    [workflows.data],
  );

  return (
    <>
      <PageHeader title="Experiments" actions={<NewExperimentButton />} />
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Experiment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className={HIDE}>Phases</TableHead>
                  <TableHead className={HIDE}>Workflows</TableHead>
                  <TableHead className={HIDE}>Started</TableHead>
                  <TableHead className={HIDE}>Duration</TableHead>
                  <TableHead className={HIDE}>Created by</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? [0, 1, 2].map((i) => (
                      <TableRow key={i} aria-hidden="true">
                        <TableCell>
                          <Skeleton width="60%" />
                        </TableCell>
                        <TableCell>
                          <Skeleton width="50%" />
                        </TableCell>
                        {[0, 1, 2, 3, 4].map((j) => (
                          <TableCell key={j} className={HIDE}>
                            <Skeleton width="40%" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  : null}
                {isError ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-status-down">
                      {describeApiError(error)}
                    </TableCell>
                  </TableRow>
                ) : null}
                {data?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-muted-foreground">
                      No experiments yet.
                    </TableCell>
                  </TableRow>
                ) : null}
                {data?.map((e) => {
                  // Workflows attach per-phase (schema epoch 2); derive the
                  // experiment-level list from the phase configs.
                  const workflowLabels = experimentsApi
                    .workflowIdsForExperiment(e)
                    .map((id) => workflowNames.get(id) ?? id);
                  const durationMs =
                    e.started_at && e.completed_at
                      ? new Date(e.completed_at).getTime() - new Date(e.started_at).getTime()
                      : null;
                  return (
                    <TableRow key={e.id}>
                      <TableCell>
                        <Link
                          to="/experiments/$experimentId"
                          params={{ experimentId: e.id }}
                          className="font-medium text-primary hover:underline"
                        >
                          {e.name}
                        </Link>
                        <div className="mt-0.5 text-[11px] font-mono text-muted-foreground">
                          {workflowLabels.join(" + ") || "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusPill {...experimentStatusPill(e.status)} />
                      </TableCell>
                      <TableCell className={HIDE}>
                        <div className="flex items-center gap-1">
                          {e.phases.map((p) => (
                            <PhaseHoverCard
                              key={p.id}
                              experimentId={e.id}
                              phaseId={p.id}
                              phase={p.name}
                              statusHint={p.status}
                              fallbackSummary={p}
                              baselinePhase={baselinePhase(e.phases)}
                            >
                              {/* A focusable trigger, so the card opens on keyboard
                                  focus too; the pill's name is the link's name. */}
                              <Link
                                to="/phases/$phaseId"
                                params={{ phaseId: p.id }}
                                className="inline-flex rounded-sm"
                              >
                                <PhasePill name={p.name} status={p.status} widthPx={28} />
                              </Link>
                            </PhaseHoverCard>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className={cn("font-mono text-xs", HIDE)}>
                        {workflowLabels.join(", ") || "—"}
                      </TableCell>
                      <TableCell className={cn("font-mono text-xs text-muted-foreground", HIDE)}>
                        {e.started_at ? formatRelative(e.started_at) : "—"}
                      </TableCell>
                      <TableCell className={cn("font-mono text-xs", HIDE)}>
                        {durationMs ? formatDurationMs(durationMs) : "—"}
                      </TableCell>
                      <TableCell className={cn("text-xs text-muted-foreground", HIDE)}>
                        {e.created_by ?? "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
