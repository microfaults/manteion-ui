/**
 * StatCard: a headline number. A mono label, the value in display type with
 * its unit, and a signed change coloured by whether it is good or bad. Loading,
 * empty and error states keep the card's size.
 */
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

export interface Delta {
  /** Signed with a true minus: "+354.4 ms", "−2.1 ms". */
  value: ReactNode;
  direction: "up" | "down" | "flat";
  /** Without it, up is good and down is bad (StatCard) or neutral (tiles). */
  tone?: "good" | "bad" | "neutral";
}

export interface StatCardProps {
  /** Shown uppercase in mono-label. */
  label: ReactNode;
  value?: ReactNode;
  /** After the value, in muted text. */
  unit?: string;
  delta?: Delta;
  /** Muted note under the value. */
  footer?: ReactNode;
  /** Top right, unless the card is simulated. */
  icon?: ReactNode;
  /** A "Simulated" badge top right, in place of the icon. */
  simulated?: boolean;
  loading?: boolean;
  /** "—" with "No data for this range". */
  empty?: boolean;
  /** "—" with this message in destructive. */
  error?: ReactNode;
  /** Accepted and ignored: tiles carry no accent colour. */
  accent?: string;
  className?: string;
  style?: CSSProperties;
}

const TONE_CLASS = {
  good: "text-status-healthy",
  bad: "text-status-down",
  neutral: "text-muted-foreground",
} as const;

const GLYPH = { up: ArrowUp, down: ArrowDown, flat: Minus } as const;

export function StatDelta({
  delta,
  fallbackTone,
}: {
  delta: Delta;
  fallbackTone: "direction" | "neutral";
}) {
  const tone =
    delta.tone ??
    (fallbackTone === "neutral"
      ? "neutral"
      : delta.direction === "up"
        ? "good"
        : delta.direction === "down"
          ? "bad"
          : "neutral");
  const Glyph = GLYPH[delta.direction];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 whitespace-nowrap text-small font-medium tabular-nums",
        TONE_CLASS[tone],
      )}
    >
      <Glyph aria-hidden="true" className="size-3 shrink-0" />
      {delta.value}
    </span>
  );
}

/** The label row shared by StatCard and SparklineTile. */
export function StatHead({ label, right }: { label: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex min-h-5 items-center justify-between gap-2">
      <span className="font-mono text-mono-label uppercase text-muted-foreground">{label}</span>
      {right ? <span className="flex shrink-0 items-center gap-1">{right}</span> : null}
    </div>
  );
}

/** The value row shared by StatCard and SparklineTile. */
export function StatValue({
  value,
  unit,
  loading,
  empty,
  skeletonWidth,
}: {
  value?: ReactNode;
  unit?: string;
  loading?: boolean;
  empty?: boolean;
  skeletonWidth: number;
}) {
  const row = "flex min-h-10 flex-wrap items-baseline gap-1.5 text-display tabular-nums";
  if (loading) {
    return (
      <div className={cn(row, "items-center")}>
        <Skeleton width={skeletonWidth} height={28} />
      </div>
    );
  }
  if (empty) {
    return (
      <div className={cn(row, "text-muted-foreground")} role="img" aria-label="No data">
        —
      </div>
    );
  }
  return (
    <div className={cn(row, "text-foreground")}>
      {value}
      {unit ? (
        <span className="text-base font-medium tracking-normal text-muted-foreground">{unit}</span>
      ) : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  unit,
  delta,
  footer,
  icon,
  simulated = false,
  loading = false,
  empty = false,
  error,
  className,
  style,
}: StatCardProps) {
  const failed = error !== undefined && error !== null && error !== false;
  return (
    <Card
      className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 px-5 py-4", className)}
      style={style}
      aria-busy={loading || undefined}
    >
      <StatHead
        label={label}
        right={
          simulated ? (
            <Badge variant="simulated" />
          ) : icon ? (
            <span className="text-muted-foreground">{icon}</span>
          ) : null
        }
      />
      <StatValue
        value={value}
        unit={unit}
        loading={loading}
        empty={empty || failed}
        skeletonWidth={120}
      />
      <div
        data-part="footer-row"
        className="flex min-h-4 min-w-0 flex-nowrap items-center gap-x-2 text-small text-muted-foreground"
      >
        {loading ? <Skeleton width={90} height={10} /> : null}
        {!loading && failed ? <span className="text-destructive">{error}</span> : null}
        {!loading && !failed && empty ? <span>No data for this range</span> : null}
        {!loading && !failed && !empty && delta ? (
          <span className="shrink-0">
            <StatDelta delta={delta} fallbackTone="direction" />
          </span>
        ) : null}
        {!loading && !failed && !empty && footer ? (
          <span
            data-part="footer"
            className="min-w-0 truncate"
            title={typeof footer === "string" ? footer : undefined}
          >
            {footer}
          </span>
        ) : null}
      </div>
    </Card>
  );
}
