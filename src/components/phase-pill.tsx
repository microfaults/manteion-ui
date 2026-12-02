import { cn } from "@/lib/utils";
import type { PhaseName, PhaseStatus } from "@/types/api";

interface PhasePillProps {
  /** Free-form phase name; family color matches by prefix (e.g. "isolation-productcatalog"). */
  name?: PhaseName;
  status?: PhaseStatus;
  /** Fixed pixel width so timelines align row-to-row. */
  width?: number;
  /** @deprecated alias for {@link PhasePillProps.width}; `width` wins when both are set. */
  widthPx?: number;
  className?: string;
  style?: React.CSSProperties;
}

// Families and states differ in shape, not colour alone (design system
// README, Phases): baseline is an outline, isolation solid, combined striped,
// pending and skipped dashed.
const BASELINE = "bg-transparent ring-[1.5px] ring-inset ring-phase-baseline";
const ISOLATION = "bg-phase-isolation";
const COMBINED =
  "bg-[repeating-linear-gradient(135deg,var(--phase-combined)_0_3px,color-mix(in_oklch,var(--phase-combined)_50%,var(--background))_3px_6px)]";
const DASHED = "border-[1.5px] border-dashed border-phase-pending bg-transparent";

const statusClasses: Record<PhaseStatus, string> = {
  pending: DASHED,
  running: ISOLATION,
  paused: "bg-status-degraded",
  completed: BASELINE,
  failed: "bg-phase-failed",
  skipped: DASHED,
  // Recording finished, frozen services still flushing — halted-looking but live.
  draining: "bg-status-degraded animate-pulse",
};

/** Phase names are free-form; the baseline/isolation/combined typology is a
 *  naming convention (e.g. "isolation-productcatalog"), so match by prefix. */
function familyClass(name: string): string | undefined {
  if (name.startsWith("baseline")) return BASELINE;
  if (name.startsWith("isolation")) return ISOLATION;
  if (name.startsWith("combined")) return COMBINED;
  return undefined;
}

export function PhasePill({
  name = "baseline",
  status = "pending",
  width,
  widthPx,
  className,
  style,
}: PhasePillProps) {
  // `width` wins over the legacy `widthPx` alias; fall back to the 32px default.
  const resolvedWidth = width ?? widthPx ?? 32;

  // Family treatment only while the phase ran or is running — pending/failed/
  // paused/skipped override with their status treatment. Running pulses.
  const colorClass =
    status === "running" || status === "completed"
      ? cn(familyClass(name) ?? statusClasses[status], status === "running" && "animate-pulse")
      : statusClasses[status];

  return (
    <span
      role="img"
      aria-label={`${name} — ${status}`}
      className={cn("inline-block h-4 rounded-sm align-middle", colorClass, className)}
      style={{ width: resolvedWidth, ...style }}
      data-phase-name={name}
      data-phase-status={status}
    />
  );
}
