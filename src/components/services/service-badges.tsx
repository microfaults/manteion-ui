import { StatusGlyph, type StatusTone } from "@/components/status-glyph";
import { cn } from "@/lib/utils";
import type { Rule, SDKInstance } from "@/types/api";
import { cva } from "class-variance-authority";

// ── Shared pill base ──────────────────────────────────────────────────────────

const pill = cva(
  "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium",
  {
    variants: {
      color: {
        green: "border-transparent bg-status-healthy-muted text-status-healthy",
        amber: "border-transparent bg-status-degraded-muted text-status-degraded",
        red: "border-transparent bg-status-down-muted text-status-down",
        blue: "border-transparent bg-primary-muted text-primary",
        muted: "border-border     bg-muted      text-muted-foreground",
        outline: "border-border     bg-transparent text-muted-foreground",
      },
    },
    defaultVariants: { color: "muted" },
  },
);

// ── StatusBadge ───────────────────────────────────────────────────────────────

type Status = SDKInstance["status"];

const statusColor: Record<NonNullable<Status>, "green" | "amber" | "red"> = {
  alive: "green",
  stale: "amber",
  dead: "red",
};

const statusTone: Record<NonNullable<Status>, StatusTone> = {
  alive: "healthy",
  stale: "degraded",
  dead: "down",
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span className={cn(pill({ color: status ? statusColor[status] : "muted" }), className)}>
      {status ? <StatusGlyph tone={statusTone[status]} /> : null}
      {status ?? "—"}
    </span>
  );
}

// ── CacheBoxBadge ─────────────────────────────────────────────────────────────

export function CacheBoxBadge({ className }: { className?: string }) {
  return <span className={cn(pill({ color: "blue" }), className)}>cache-box</span>;
}

// ── RuleTypeBadge ─────────────────────────────────────────────────────────────

// Non-cachebox rules show their execution mode (not the fault category).
const modeColor: Record<Rule["mode"], "blue" | "muted"> = {
  inline: "blue",
  background: "muted",
};

// leading-normal: the panel rows it sits in set no line-height, so it would
// otherwise take the body's 20px.
export function RuleTypeBadge({ rule }: { rule: Rule }) {
  if (rule.action.type === "cachebox") {
    return <span className={cn(pill({ color: "outline" }), "leading-normal")}>cache-box</span>;
  }
  return (
    <span className={cn(pill({ color: modeColor[rule.mode] }), "leading-normal")}>{rule.mode}</span>
  );
}
