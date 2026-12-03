/**
 * SparklineTile: a stat tile with a 36px sparkline under the value, for the
 * dashboard. Simulated numbers carry the "Simulated" badge.
 */
import type { SeriesColor } from "@/components/charts/scale";
import { Sparkline } from "@/components/charts/sparkline";
import { type Delta, StatDelta, StatHead, StatValue } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { CSSProperties, ReactNode } from "react";

export interface SparklineTileProps {
  label: ReactNode;
  value?: ReactNode;
  unit?: string;
  /** `tone` defaults to neutral here. */
  delta?: Delta;
  data?: readonly number[];
  /** 1 rate, 2 p99 latency, 3 success, 4 errors, 6 p50. */
  series?: SeriesColor;
  footer?: ReactNode;
  simulated?: boolean;
  loading?: boolean;
  /** Keeps the tile's height with a dashed baseline. */
  empty?: boolean;
  /** Top right, e.g. a GrafanaButton in the operator build. */
  action?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function SparklineTile({
  label,
  value,
  unit,
  delta,
  data = [],
  series = 1,
  footer,
  simulated = false,
  loading = false,
  empty = false,
  action,
  className,
  style,
}: SparklineTileProps) {
  return (
    <Card
      className={cn("grid min-w-0 gap-2 px-5 pb-3 pt-4", className)}
      style={style}
      aria-busy={loading || undefined}
    >
      <StatHead
        label={label}
        right={
          simulated || action ? (
            <>
              {simulated ? <Badge variant="simulated" /> : null}
              {action}
            </>
          ) : null
        }
      />
      <StatValue value={value} unit={unit} loading={loading} empty={empty} skeletonWidth={110} />
      {loading ? (
        <Skeleton height={36} />
      ) : empty ? (
        <div data-part="baseline" className="h-9 border-b border-dashed border-border-strong" />
      ) : (
        <Sparkline data={data} series={series} />
      )}
      <div className="flex min-h-4 flex-wrap items-center gap-x-2 gap-y-1 text-small text-muted-foreground">
        {!loading && !empty && delta ? <StatDelta delta={delta} fallbackTone="neutral" /> : null}
        {!loading && empty ? <span>No data for this range</span> : null}
        {!loading && footer ? <span>{footer}</span> : null}
      </div>
    </Card>
  );
}
