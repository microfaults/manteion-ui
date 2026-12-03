import { Hourglass, LoaderCircle, type LucideIcon, Pause, SkipForward, X } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";
import type { PhaseName, PhaseStatus } from "@/types/api";

export type PhaseFamily = "baseline" | "isolation" | "combined";

/** Phase names are free-form; the family is a naming convention
 *  ("isolation-productcatalog"), so match by prefix. Anything else draws as
 *  a baseline. */
export function phaseFamily(name = ""): PhaseFamily {
  if (name.startsWith("isolation")) return "isolation";
  if (name.startsWith("combined")) return "combined";
  return "baseline";
}

// Families differ in shape (design system README, Phases): baseline is an
// outline, isolation solid, combined striped. Statuses that override the
// family: pending and skipped dashed, failed, paused and draining filled.
const FAMILY: Record<PhaseFamily, string> = {
  baseline: "bg-transparent ring-[1.5px] ring-inset ring-phase-baseline text-phase-baseline",
  isolation: "bg-phase-isolation",
  combined:
    "bg-[repeating-linear-gradient(135deg,var(--phase-combined)_0_3px,color-mix(in_oklch,var(--phase-combined)_50%,var(--background))_3px_6px)]",
};

const DASHED =
  "border-[1.5px] border-dashed border-phase-pending bg-transparent text-phase-pending";

const STATUS: Partial<Record<PhaseStatus, string>> = {
  pending: DASHED,
  skipped: DASHED,
  failed: "bg-phase-failed",
  paused: "bg-status-degraded",
  draining: "bg-status-degraded",
};

// Status by glyph: the pill's shape keeps the family.
const GLYPH: Partial<Record<PhaseStatus, LucideIcon>> = {
  failed: X,
  paused: Pause,
  draining: Hourglass,
  skipped: SkipForward,
  running: LoaderCircle,
};

interface PhasePillProps {
  /** Free-form phase name; its prefix picks the family. */
  name?: PhaseName;
  status?: PhaseStatus;
  /** Overrides the family derived from the name. */
  family?: PhaseFamily;
  /** Fixed pixel width so timelines align row-to-row. */
  width?: number;
  /** @deprecated alias for {@link PhasePillProps.width}; `width` wins when both are set. */
  widthPx?: number;
  /** A chip: a 14px swatch, the name in mono and the status glyph. */
  showLabel?: boolean;
  /** The chip's text; the name by default. */
  label?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function PhasePill({
  name = "baseline",
  status = "pending",
  family,
  width,
  widthPx,
  showLabel = false,
  label,
  className,
  style,
}: PhasePillProps) {
  const fam = family ?? phaseFamily(name);
  const Glyph = GLYPH[status];
  const running = status === "running";
  const treatment = STATUS[status] ?? FAMILY[fam];

  if (!showLabel) {
    return (
      <span
        role="img"
        aria-label={`${name}, ${status}`}
        data-phase-name={name}
        data-phase-status={status}
        className={cn(
          "relative inline-flex h-4 shrink-0 items-center justify-center overflow-hidden rounded-sm align-middle text-primary-foreground",
          treatment,
          running && "animate-pulse",
          className,
        )}
        style={{ width: width ?? widthPx ?? 32, ...style }}
      >
        {Glyph ? (
          <Glyph
            aria-hidden="true"
            strokeWidth={2.75}
            className={cn("size-2.5 shrink-0", running && "animate-spin")}
          />
        ) : null}
      </span>
    );
  }

  return (
    <span
      data-phase-name={name}
      data-phase-status={status}
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-sm border border-border bg-muted pl-1 pr-2 align-middle font-mono text-[11px] font-medium leading-4 text-foreground",
        className,
      )}
      style={style}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block size-3.5 shrink-0 rounded-sm",
          treatment,
          running && "animate-pulse",
        )}
      />
      <span>{label ?? name}</span>
      {Glyph ? (
        <Glyph
          aria-hidden="true"
          className={cn(
            "size-3 shrink-0",
            status === "failed" ? "text-phase-failed" : "text-muted-foreground",
            running && "animate-spin",
          )}
        />
      ) : null}
      <span className="sr-only">, {status}</span>
    </span>
  );
}
