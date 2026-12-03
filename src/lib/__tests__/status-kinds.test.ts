import { experimentStatusPill, phaseStatusPill } from "@/lib/status-kinds";
import { ExperimentStatusSchema, PhaseStatusSchema } from "@/types/api";
import { describe, expect, it } from "vitest";

describe("status kinds", () => {
  it("maps every phase status to a kind and its own word", () => {
    const got = Object.fromEntries(
      PhaseStatusSchema.options.map((s) => [s, phaseStatusPill(s)] as const),
    );
    expect(got).toEqual({
      pending: { kind: "pending", label: "Pending" },
      running: { kind: "running", label: "Running" },
      paused: { kind: "paused", label: "Paused" },
      completed: { kind: "completed", label: "Completed" },
      failed: { kind: "failed", label: "Failed" },
      skipped: { kind: "unknown", label: "Skipped" },
      draining: { kind: "paused", label: "Draining" },
    });
  });

  it("maps every experiment status to a kind and its own word", () => {
    const got = Object.fromEntries(
      ExperimentStatusSchema.options.map((s) => [s, experimentStatusPill(s)] as const),
    );
    expect(got).toEqual({
      planned: { kind: "pending", label: "Planned" },
      running: { kind: "running", label: "Running" },
      completed: { kind: "completed", label: "Completed" },
      failed: { kind: "failed", label: "Failed" },
      cancelled: { kind: "stopped", label: "Cancelled" },
    });
  });

  it("never relabels a borrowed kind with the kind's word", () => {
    expect(phaseStatusPill("draining").label).not.toBe("Paused");
    expect(phaseStatusPill("skipped").label).not.toBe("Unknown");
    expect(experimentStatusPill("planned").label).not.toBe("Pending");
    expect(experimentStatusPill("cancelled").label).not.toBe("Stopped");
  });
});
