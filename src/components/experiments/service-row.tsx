import { CacheBoxIndicator, type CacheBoxInfo } from "@/components/experiments/cache-box-indicator";
import type { StatusKind } from "@/components/status-dot";
import { StatusPill } from "@/components/status-pill";
import type { StatusPillKind } from "@/lib/status-kinds";
import { cn } from "@/lib/utils";

export interface ServiceRowProps {
  /** Full registered name, shown in mono and never shortened. */
  name: string;
  /** Sub-line: "3 pods · v1.4.2". */
  subtitle?: string;
  status?: StatusKind;
  /** The value on the right, e.g. "412 req/s". */
  hint?: string;
  /** Cache-box telemetry object (renders the indicator) or falsy for none. */
  cacheBox?: CacheBoxInfo | boolean | null;
  selected?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}

const PILL: Record<StatusKind, StatusPillKind> = {
  healthy: "healthy",
  degraded: "degraded",
  down: "down",
  unknown: "unknown",
  complete: "completed",
  running: "running",
  stopped: "stopped",
};

/** Status order for service lists: down first, healthy last. */
export const SERVICE_STATUS_ORDER: Record<StatusKind, number> = {
  down: 0,
  degraded: 1,
  unknown: 2,
  stopped: 3,
  running: 4,
  complete: 5,
  healthy: 6,
};

/**
 * One service in a compact list: a plain StatusPill glyph (its word visually
 * hidden and read before the name), the full service name in mono, a
 * sub-line and one right-aligned value. A clickable row is a button.
 */
export function ServiceRow({
  name,
  subtitle,
  status = "unknown",
  hint,
  cacheBox,
  selected,
  onClick,
  style,
}: ServiceRowProps) {
  const interactive = typeof onClick === "function";
  // Only an object payload renders the indicator — boolean true/false is a presence hint.
  const cacheBoxInfo = cacheBox && typeof cacheBox === "object" ? (cacheBox as CacheBoxInfo) : null;
  const className = cn(
    "flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left sm:min-h-12",
    selected && "bg-primary-muted",
    interactive &&
      "cursor-pointer transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  );
  const content = (
    <>
      <StatusPill kind={PILL[status]} variant="plain" hideLabel />
      <div className="min-w-0 flex-1">
        <div className="font-mono text-sm text-foreground [overflow-wrap:anywhere]">{name}</div>
        {subtitle ? <div className="truncate text-xs text-muted-foreground">{subtitle}</div> : null}
      </div>
      {hint ? (
        <span className="shrink-0 whitespace-nowrap font-mono text-xs tabular-nums text-muted-foreground">
          {hint}
        </span>
      ) : null}
      {cacheBoxInfo ? <CacheBoxIndicator info={cacheBoxInfo} /> : null}
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        onClick={onClick}
        className={className}
        style={style}
      >
        {content}
      </button>
    );
  }
  return (
    <div aria-current={selected ? "true" : undefined} className={className} style={style}>
      {content}
    </div>
  );
}
