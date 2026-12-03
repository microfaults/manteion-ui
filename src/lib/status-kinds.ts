import type { ExperimentStatus, PhaseStatus } from "@/types/api";

/** The StatusPill kinds (design system README, StatusPill). */
export type StatusPillKind =
  | "healthy"
  | "degraded"
  | "down"
  | "unknown"
  | "running"
  | "completed"
  | "failed"
  | "pending"
  | "paused"
  | "stopped"
  | "live";

export interface StatusPillSpec {
  kind: StatusPillKind;
  /** The status's own word, in sentence case. */
  label: string;
}

// Statuses without a kind of their own borrow the nearest kind's glyph and
// tone but keep their own word: draining is not "Paused", skipped is not
// "Unknown", planned is not "Pending", cancelled is not "Stopped".
const PHASE: Record<PhaseStatus, StatusPillSpec> = {
  pending: { kind: "pending", label: "Pending" },
  running: { kind: "running", label: "Running" },
  paused: { kind: "paused", label: "Paused" },
  completed: { kind: "completed", label: "Completed" },
  failed: { kind: "failed", label: "Failed" },
  skipped: { kind: "unknown", label: "Skipped" },
  draining: { kind: "paused", label: "Draining" },
};

const EXPERIMENT: Record<ExperimentStatus, StatusPillSpec> = {
  planned: { kind: "pending", label: "Planned" },
  running: { kind: "running", label: "Running" },
  completed: { kind: "completed", label: "Completed" },
  failed: { kind: "failed", label: "Failed" },
  cancelled: { kind: "stopped", label: "Cancelled" },
};

export function phaseStatusPill(status: PhaseStatus): StatusPillSpec {
  return PHASE[status];
}

export function experimentStatusPill(status: ExperimentStatus): StatusPillSpec {
  return EXPERIMENT[status];
}
