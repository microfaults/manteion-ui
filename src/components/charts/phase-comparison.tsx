/**
 * PhaseComparison: one metric side by side for each phase of a run (before,
 * fault, after), with the value printed on every bar. Plain phases are
 * outlined, the fault bar is solid, pending bars are dashed. Each bar is a
 * tab stop whose readout gives the value and the change against the first
 * phase. A port of the design system's PhaseComparison.
 */
import { fitLabel, formatTick, formatValue, niceTicks, withUnit } from "@/components/charts/scale";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useElementWidth } from "@/lib/use-element-width";
import { cn } from "@/lib/utils";
import { type ReactNode, useState } from "react";

export interface ComparedPhase {
  label: string;
  sublabel?: string;
  /** Without a value the phase is drawn as pending (dashed, "—"). */
  value?: number;
  kind?: "plain" | "fault";
}

export interface PhaseComparisonProps {
  title?: string;
  subtitle?: ReactNode;
  phases: readonly ComparedPhase[];
  /** Default "ms". */
  unit?: string;
  /** Values keep the precision they were recorded with. */
  format?: (v: number) => string;
  height?: number;
  yMax?: number;
  caption?: ReactNode;
  loading?: boolean;
  empty?: boolean | string;
  activeIndex?: number;
  simulated?: boolean;
  card?: boolean;
  className?: string;
}

const STATE = "grid place-items-center rounded-md border border-dashed border-border-strong";

const BAR_CLASS = {
  plain: "fill-transparent stroke-phase-baseline",
  fault: "fill-chart-2",
  pending: "fill-transparent stroke-phase-pending",
} as const;

export function PhaseComparison({
  title,
  subtitle,
  phases,
  unit = "ms",
  format = formatValue,
  height = 240,
  yMax,
  caption,
  loading = false,
  empty = false,
  activeIndex,
  simulated = false,
  card = true,
  className,
}: PhaseComparisonProps) {
  const [rootRef, measured] = useElementWidth();
  const [active, setActive] = useState<number | null>(null);
  const ai = activeIndex ?? active;
  const W = Math.max(280, measured || 560);
  const H = height;
  const m = { l: 48, r: 12, t: 24, b: 44 };
  const values = phases.flatMap((p) => (typeof p.value === "number" ? [p.value] : []));
  const { ticks, top } = niceTicks(yMax ?? Math.max(1, ...values), 4);
  const slot = (W - m.l - m.r) / Math.max(1, phases.length);
  const bw = Math.min(88, slot * 0.46);
  const y = (v: number) => m.t + (1 - v / top) * (H - m.t - m.b);
  const first = phases[0];
  const base = typeof first?.value === "number" ? first.value : null;
  const firstName = first?.label ?? "";

  /** "+354.4 ms" or "−2.1 ms", with a true minus, rounded to one decimal. */
  const change = (v: number) => {
    const d = Math.round((v - (base ?? 0)) * 10) / 10;
    return `${d >= 0 ? "+" : "−"}${withUnit(format(Math.abs(d)), unit)}`;
  };
  const describe = (p: ComparedPhase, i: number) => {
    if (typeof p.value !== "number") return `${p.label}: not measured yet`;
    const head = `${p.label}${p.sublabel ? `, ${p.sublabel}` : ""}: ${withUnit(format(p.value), unit)}`;
    return base !== null && i > 0 ? `${head}, ${change(p.value)} vs ${firstName}` : head;
  };

  let plot: ReactNode;
  if (loading) {
    plot = (
      <div
        className={cn(STATE, "items-end gap-6 px-12 py-6")}
        style={{
          height: H,
          gridTemplateColumns: `repeat(${Math.max(3, phases.length)}, minmax(0, 1fr))`,
        }}
        aria-busy="true"
      >
        {[0.25, 0.9, 0.2].map((h) => (
          <Skeleton
            key={h}
            width="60%"
            height={`${h * (H - 60)}px`}
            className="justify-self-center"
          />
        ))}
      </div>
    );
  } else if (empty || !phases.length) {
    plot = (
      <div className={STATE} style={{ height: H }}>
        <EmptyState
          kind="no-data"
          compact
          title={typeof empty === "string" ? empty : "No completed phases yet"}
          description="Bars appear as each phase finishes."
        />
      </div>
    );
  } else {
    const shown = ai !== null && ai !== undefined ? phases[ai] : undefined;
    const shownValue = typeof shown?.value === "number" ? shown.value : null;
    plot = (
      <div className="relative min-w-0">
        <svg
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`${title || "Comparison"}. ${phases.map(describe).join(". ")}.`}
          className="block w-full overflow-visible"
        >
          <g className="fill-muted-foreground text-[11px] tabular-nums">
            {ticks.map((v) => (
              <g key={v}>
                <line
                  x1={m.l}
                  x2={W - m.r}
                  y1={y(v)}
                  y2={y(v)}
                  className="stroke-chart-grid"
                  strokeWidth={1}
                  shapeRendering="crispEdges"
                />
                <text x={m.l - 8} y={y(v) + 4} textAnchor="end" data-part="y-tick">
                  {formatTick(v)}
                </text>
              </g>
            ))}
          </g>
          <line
            x1={m.l}
            x2={W - m.r}
            y1={y(0)}
            y2={y(0)}
            className="stroke-border-strong"
            strokeWidth={1}
            shapeRendering="crispEdges"
          />
          {phases.map((p, i) => {
            const cx = m.l + slot * i + slot / 2;
            const has = typeof p.value === "number";
            const top0 = has ? Math.min(y(p.value as number), y(0) - 2) : y(top * 0.18);
            const kind = has ? (p.kind ?? "plain") : "pending";
            const solid = kind === "fault";
            return (
              // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: each bar is a tab stop that shows its readout, described as an image
              <g
                key={`${p.label}-${i}`}
                tabIndex={0}
                role="img"
                aria-label={describe(p, i)}
                data-part="bar"
                className="group/bar outline-none"
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              >
                <rect
                  x={cx - bw / 2 - 8}
                  y={m.t}
                  width={bw + 16}
                  height={H - m.t - m.b}
                  className="fill-transparent"
                />
                <rect
                  data-kind={kind}
                  x={cx - bw / 2 + (solid ? 0 : 0.75)}
                  y={top0}
                  width={bw - (solid ? 0 : 1.5)}
                  height={y(0) - top0}
                  rx={2}
                  strokeWidth={solid ? undefined : 1.5}
                  strokeDasharray={kind === "pending" ? "4 3" : undefined}
                  className={BAR_CLASS[kind]}
                />
                {ai === i ? (
                  <rect
                    x={cx - bw / 2 - 4}
                    y={top0 - 4}
                    width={bw + 8}
                    height={y(0) - top0 + 8}
                    rx={4}
                    strokeWidth={1.5}
                    className="fill-none stroke-muted-foreground group-focus-visible/bar:stroke-ring group-focus-visible/bar:[stroke-width:2]"
                  />
                ) : null}
                <text
                  x={cx}
                  y={top0 - 8}
                  textAnchor="middle"
                  data-part="bar-value"
                  className="fill-foreground text-[12px] font-semibold tabular-nums"
                >
                  {has ? withUnit(format(p.value as number), unit) : "—"}
                </text>
                <text
                  x={cx}
                  y={H - m.b + 18}
                  textAnchor="middle"
                  className="fill-foreground text-[12px] font-medium"
                >
                  {fitLabel(p.label, slot - 12)}
                </text>
                {p.sublabel ? (
                  <text
                    x={cx}
                    y={H - m.b + 34}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[11px]"
                  >
                    {fitLabel(p.sublabel, slot - 12)}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
        {shown && shownValue !== null && ai !== null && ai !== undefined ? (
          <div
            aria-hidden="true"
            data-part="readout"
            className="pointer-events-none absolute top-0 z-popover min-w-[168px] rounded-md border border-border bg-popover px-3 py-2 text-small text-popover-foreground shadow-popover"
            style={{
              left: `${(
                (Math.min(W - 200, Math.max(0, m.l + slot * ai + slot / 2 + bw / 2 + 8)) / W) * 100
              ).toFixed(2)}%`,
            }}
          >
            <div className="mb-1 font-mono text-[11px] text-muted-foreground">
              {shown.label}
              {shown.sublabel ? ` · ${shown.sublabel}` : ""}
            </div>
            <div className="flex items-center gap-2">
              <span>{title || "Value"}</span>
              <span className="ml-auto pl-3 font-mono text-mono-value text-mono">
                {withUnit(format(shownValue), unit)}
              </span>
            </div>
            {ai > 0 && base !== null ? (
              <div className="flex items-center gap-2">
                <span>vs {firstName}</span>
                <span className="ml-auto pl-3 font-mono text-mono-value text-mono">
                  {change(shownValue)}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  }

  const legendRect = "h-2.5 w-5 shrink-0";
  const body = (
    <div ref={rootRef} className={cn("grid min-w-0 gap-3", !card && className)}>
      {title || subtitle || simulated ? (
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="grid min-w-0 gap-0.5">
            {title ? <h3 className="text-heading text-foreground">{title}</h3> : null}
            {subtitle ? <div className="text-small text-muted-foreground">{subtitle}</div> : null}
          </div>
          {simulated ? <Badge variant="simulated" /> : null}
        </div>
      ) : null}
      {plot}
      {!loading && !empty && phases.length ? (
        <div className="flex flex-wrap justify-between gap-2">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-small text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <svg viewBox="0 0 20 10" aria-hidden="true" className={legendRect}>
                <rect
                  x="1"
                  y="1"
                  width="18"
                  height="8"
                  rx="1.5"
                  strokeWidth={1.5}
                  className="fill-transparent stroke-phase-baseline"
                />
              </svg>
              Plain, no fault
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg viewBox="0 0 20 10" aria-hidden="true" className={legendRect}>
                <rect x="0" y="0" width="20" height="10" rx="1.5" className="fill-chart-2" />
              </svg>
              Fault injected
            </span>
            {phases.some((p) => typeof p.value !== "number") ? (
              <span className="inline-flex items-center gap-1.5">
                <svg viewBox="0 0 20 10" aria-hidden="true" className={legendRect}>
                  <rect
                    x="1"
                    y="1"
                    width="18"
                    height="8"
                    rx="1.5"
                    strokeWidth={1.5}
                    strokeDasharray="3 2"
                    className="fill-transparent stroke-phase-pending"
                  />
                </svg>
                Not run yet
              </span>
            ) : null}
          </div>
          {caption ? <div className="text-small text-muted-foreground">{caption}</div> : null}
        </div>
      ) : null}
    </div>
  );

  return card ? <Card className={cn("min-w-0 px-5 py-4", className)}>{body}</Card> : body;
}
