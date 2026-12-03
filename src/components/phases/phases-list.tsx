/**
 * Phases — the logical unit of operation (decision 2: "Runs" renamed). One
 * row per phase across every experiment, from the flat GET /api/v1/phases.
 */

import { PhasePill } from "@/components/phase-pill";
import { StatusPill } from "@/components/status-pill";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { phasesApi } from "@/lib/api";
import { describeApiError } from "@/lib/api-errors";
import { phaseDurationMs } from "@/lib/phase-metrics";
import { phaseStatusPill } from "@/lib/status-kinds";
import { cn, formatDurationMs, formatRelative } from "@/lib/utils";

import { ACTIVE_PHASE_STATUSES, type PhaseListItem, type PhaseStatus } from "@/types/api";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

/** Columns a list drops below the nav breakpoint (900px): it keeps its
 *  identifying column and its status; the rest is one tap away. */
const HIDE = "max-nav:hidden";

const STATUS_FILTERS: { value: "all" | "active" | PhaseStatus; label: string }[] = [
  { value: "all", label: "all statuses" },
  { value: "active", label: "in flight" },
  { value: "pending", label: "pending" },
  { value: "running", label: "running" },
  { value: "draining", label: "draining" },
  { value: "paused", label: "paused" },
  { value: "completed", label: "completed" },
  { value: "failed", label: "failed" },
  { value: "skipped", label: "skipped" },
];

/** Newest activity first: in-flight phases, then by start time, then plan order. */
export function sortPhases(items: readonly PhaseListItem[]): PhaseListItem[] {
  return [...items].sort((a, b) => {
    const activeA = ACTIVE_PHASE_STATUSES.has(a.status) ? 0 : 1;
    const activeB = ACTIVE_PHASE_STATUSES.has(b.status) ? 0 : 1;
    if (activeA !== activeB) return activeA - activeB;
    const startA = a.started_at ? Date.parse(a.started_at) : 0;
    const startB = b.started_at ? Date.parse(b.started_at) : 0;
    if (startA !== startB) return startB - startA;
    if (a.experiment_id !== b.experiment_id)
      return a.experiment_name.localeCompare(b.experiment_name);
    return (a.position ?? 0) - (b.position ?? 0);
  });
}

export function PhasesList() {
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]["value"]>("all");
  const [search, setSearch] = useState("");
  const phases = useQuery({
    queryKey: ["phases"],
    queryFn: () => phasesApi.listPhases(),
    retry: false,
    refetchInterval: (q) =>
      q.state.data?.some((p) => ACTIVE_PHASE_STATUSES.has(p.status)) ? 10_000 : false,
  });

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sortPhases(phases.data ?? []).filter(
      (p) =>
        (status === "all" ||
          (status === "active" ? ACTIVE_PHASE_STATUSES.has(p.status) : p.status === status)) &&
        (!needle ||
          p.name.toLowerCase().includes(needle) ||
          p.experiment_name.toLowerCase().includes(needle)),
    );
  }, [phases.data, status, search]);

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <Input
          aria-label="Filter phases"
          size="sm"
          className="w-64"
          placeholder="phase or experiment name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          aria-label="Status filter"
          size="sm"
          className="w-40"
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          options={STATUS_FILTERS}
        />
        <span className="ml-auto text-xs tabular-nums text-muted-foreground">
          {phases.data ? `${rows.length} of ${phases.data.length} phases` : ""}
        </span>
      </div>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Phase</TableHead>
              <TableHead className={HIDE}>Experiment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className={cn("text-right", HIDE)}>Workflows</TableHead>
              <TableHead className={cn("text-right", HIDE)}>Frozen</TableHead>
              <TableHead className={HIDE}>Started</TableHead>
              <TableHead className={HIDE}>Duration</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {phases.isLoading
              ? [0, 1, 2].map((i) => (
                  <TableRow key={i} aria-hidden="true">
                    <TableCell>
                      <Skeleton width="60%" />
                    </TableCell>
                    <TableCell className={HIDE}>
                      <Skeleton width="50%" />
                    </TableCell>
                    <TableCell>
                      <Skeleton width="50%" />
                    </TableCell>
                    {[0, 1, 2, 3].map((j) => (
                      <TableCell key={j} className={HIDE}>
                        <Skeleton width="40%" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : null}
            {phases.isError ? (
              <TableRow>
                <TableCell colSpan={7} className="text-status-down">
                  {describeApiError(phases.error)}
                </TableCell>
              </TableRow>
            ) : null}
            {phases.data && rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-muted-foreground">
                  {phases.data.length === 0
                    ? "No phases yet — create an experiment."
                    : "No phases match."}
                </TableCell>
              </TableRow>
            ) : null}
            {rows.map((p) => {
              const duration = phaseDurationMs(p);
              return (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <PhasePill name={p.name} status={p.status} widthPx={12} />
                      <Link
                        to="/phases/$phaseId"
                        params={{ phaseId: p.id }}
                        className="font-mono text-sm font-medium text-primary hover:underline"
                      >
                        {p.name}
                      </Link>
                      {p.position != null ? (
                        <span className="text-[11px] text-muted-foreground">#{p.position + 1}</span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className={HIDE}>
                    <Link
                      to="/experiments/$experimentId"
                      params={{ experimentId: p.experiment_id }}
                      className="text-sm hover:underline"
                    >
                      {p.experiment_name || p.experiment_id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <StatusPill {...phaseStatusPill(p.status)} />
                  </TableCell>
                  <TableCell className={cn("text-right font-mono text-xs", HIDE)}>
                    {p.workflow_ids.length}
                  </TableCell>
                  <TableCell className={cn("text-right font-mono text-xs", HIDE)}>
                    {p.frozen_service_count}
                  </TableCell>
                  <TableCell className={cn("font-mono text-xs text-muted-foreground", HIDE)}>
                    {p.started_at ? formatRelative(p.started_at) : "—"}
                  </TableCell>
                  <TableCell className={cn("font-mono text-xs", HIDE)}>
                    {duration != null
                      ? `${formatDurationMs(duration)}${p.completed_at ? "" : " so far"}`
                      : "—"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
