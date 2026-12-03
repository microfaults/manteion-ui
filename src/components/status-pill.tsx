import {
  CircleCheck,
  CircleDashed,
  CirclePause,
  CircleX,
  LoaderCircle,
  type LucideIcon,
  Square,
  TriangleAlert,
} from "lucide-react";
import type * as React from "react";

import type { StatusPillKind } from "@/lib/status-kinds";
import { cn } from "@/lib/utils";

type Tone = "healthy" | "degraded" | "down" | "unknown" | "running";

const KINDS: Record<StatusPillKind, { tone: Tone; glyph: LucideIcon | null; word: string }> = {
  healthy: { tone: "healthy", glyph: CircleCheck, word: "Healthy" },
  completed: { tone: "healthy", glyph: CircleCheck, word: "Completed" },
  degraded: { tone: "degraded", glyph: TriangleAlert, word: "Degraded" },
  paused: { tone: "degraded", glyph: CirclePause, word: "Paused" },
  down: { tone: "down", glyph: CircleX, word: "Down" },
  failed: { tone: "down", glyph: CircleX, word: "Failed" },
  unknown: { tone: "unknown", glyph: CircleDashed, word: "Unknown" },
  pending: { tone: "unknown", glyph: CircleDashed, word: "Pending" },
  stopped: { tone: "unknown", glyph: Square, word: "Stopped" },
  running: { tone: "running", glyph: LoaderCircle, word: "Running" },
  // Live is a pulsing dot rather than a glyph.
  live: { tone: "healthy", glyph: null, word: "Live" },
};

const TINT: Record<Tone, string> = {
  healthy: "bg-status-healthy-muted text-status-healthy",
  degraded: "bg-status-degraded-muted text-status-degraded",
  down: "bg-status-down-muted text-status-down",
  unknown: "bg-status-unknown-muted text-status-unknown",
  running: "bg-primary-muted text-primary",
};

const GLYPH_COLOUR: Record<Tone, string> = {
  healthy: "text-status-healthy",
  degraded: "text-status-degraded",
  down: "text-status-down",
  unknown: "text-status-unknown",
  running: "text-primary",
};

export interface StatusPillProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  kind?: StatusPillKind;
  /** Overrides the kind's word, e.g. "Draining". */
  label?: React.ReactNode;
  /** `plain` drops the tint for dense tables: glyph in colour, word in
   *  foreground. */
  variant?: "tint" | "plain";
  /** Plain only: keeps the word for screen readers, visually hidden. */
  hideLabel?: boolean;
  className?: string;
}

/** A status as a glyph and a word, never colour alone. */
export function StatusPill({
  kind = "unknown",
  label,
  variant = "tint",
  hideLabel,
  className,
  ...props
}: StatusPillProps) {
  const { tone, glyph: Glyph, word } = KINDS[kind];
  const plain = variant === "plain";
  const glyphClass = cn(
    "shrink-0",
    plain ? cn("size-3.5", GLYPH_COLOUR[tone]) : "size-3",
    kind === "running" && "animate-spin",
  );
  return (
    <span
      {...props}
      data-status-kind={kind}
      className={cn(
        "inline-flex items-center whitespace-nowrap align-middle",
        plain
          ? "gap-1.5 bg-transparent p-0 text-body text-foreground"
          : cn("h-5 gap-1 rounded-sm pl-1 pr-1.5 text-small font-medium", TINT[tone]),
        className,
      )}
    >
      {Glyph ? (
        <Glyph aria-hidden="true" className={glyphClass} />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "mx-0.5 size-2 shrink-0 animate-pulse rounded-full bg-current",
            plain && GLYPH_COLOUR[tone],
          )}
        />
      )}
      <span className={cn(plain && hideLabel && "sr-only")}>{label ?? word}</span>
    </span>
  );
}
