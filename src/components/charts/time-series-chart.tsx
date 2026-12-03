/**
 * TimeSeriesChart: a hand-drawn SVG panel with axes from zero, phase bands,
 * up to six series each with its own dash pattern, direct end labels, and a
 * pointer or keyboard readout announced through a polite live region. "View
 * as table" lists every sample. Loading, empty and error states keep the
 * panel's size. A port of the design system's TimeSeriesChart.
 */
import {
  SERIES_DASH,
  SERIES_FILL,
  SERIES_STROKE,
  type SeriesColor,
  formatTick,
  formatValue,
  niceTicks,
  seriesColor,
  withUnit,
} from "@/components/charts/scale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useElementWidth } from "@/lib/use-element-width";
import { cn } from "@/lib/utils";
import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";

export interface ChartSeries {
  name: string;
  /** The same timestamps in every series. */
  data: ReadonlyArray<readonly [number, number] | { t: number; v: number }>;
  color?: SeriesColor;
}

export interface PhaseBand {
  from: number;
  to: number;
  label: string;
  /** The fault band is tinted. */
  kind?: "fault";
}

export interface TimeSeriesChartProps {
  title?: string;
  subtitle?: ReactNode;
  series: readonly ChartSeries[];
  bands?: readonly PhaseBand[];
  unit?: string;
  height?: number;
  yMax?: number;
  formatX?: (t: number) => string;
  /** Formats values in the readout, the live region and the table. */
  format?: (v: number) => string;
  /** Default: three series or fewer. */
  endLabels?: boolean;
  /** Default: more than one series and no end labels. */
  legend?: boolean;
  simulated?: boolean;
  actions?: ReactNode;
  loading?: boolean;
  empty?: boolean | string;
  /** The empty state's second line. */
  emptyDescription?: ReactNode;
  error?: ReactNode;
  readoutIndex?: number;
  card?: boolean;
  className?: string;
}

interface Point {
  t: number;
  v: number;
}

const toPoint = (d: readonly [number, number] | { t: number; v: number }): Point =>
  Array.isArray(d) ? { t: d[0], v: d[1] } : (d as Point);

export function Swatch({ color }: { color: SeriesColor }) {
  return (
    <svg viewBox="0 0 20 10" aria-hidden="true" className="h-2.5 w-5 shrink-0">
      <line
        x1="1"
        y1="5"
        x2="19"
        y2="5"
        className={cn("fill-none", SERIES_STROKE[color])}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={SERIES_DASH[color]}
      />
    </svg>
  );
}

/** Legend in plot order; every entry shows the line style, not just the colour. */
export function ChartLegend({ series }: { series: readonly ChartSeries[] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-small text-muted-foreground">
      {series.map((s, i) => (
        <li key={s.name} className="inline-flex items-center gap-1.5">
          <Swatch color={seriesColor(s.color, i)} />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

/** A band's label cut to the band's width: 10px mono with 0.08em tracking
 *  is about 7.2px a character. A band too narrow for four characters gets no
 *  label; its name stays in the readout, the live region and the table. */
export function bandLabel(text: string, px: number): string | null {
  const max = Math.floor(px / 7.2);
  if (max < 4) return null;
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

const STATE = "grid place-items-center rounded-md border border-dashed border-border-strong";

export function TimeSeriesChart({
  title,
  subtitle,
  series,
  bands = [],
  unit = "",
  height = 220,
  yMax,
  formatX = (t) => `${t}s`,
  format = formatValue,
  endLabels,
  legend,
  simulated = false,
  actions,
  loading = false,
  empty = false,
  emptyDescription = "Pick a longer range, or start a run to record data.",
  error,
  readoutIndex,
  card = true,
  className,
}: TimeSeriesChartProps) {
  const [rootRef, measured] = useElementWidth();
  const plotRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const pts = series.map((s) => s.data.map(toPoint));
  const colors = series.map((s, i) => seriesColor(s.color, i));
  const n = pts[0]?.length ?? 0;
  const ts = n ? (pts[0] as Point[]).map((p) => p.t) : [];
  const idx = readoutIndex ?? hover;
  const failed = error !== undefined && error !== null && error !== false;

  // The x domain spans the bands as well as the samples, so a phase band that
  // starts before the first sample is drawn from its start.
  const starts = [...(ts.length ? [ts[0] as number] : []), ...bands.map((b) => b.from)];
  const ends = [...(ts.length ? [ts[ts.length - 1] as number] : []), ...bands.map((b) => b.to)];
  const t0 = starts.length ? Math.min(...starts) : 0;
  const t1 = ends.length ? Math.max(...ends) : 1;

  const values = pts.flat().map((p) => p.v);
  const vmax = yMax ?? Math.max(1, ...values);
  const { ticks, top } = niceTicks(vmax, 4);
  const useEnd = endLabels ?? series.length <= 3;
  const m = { l: 44, r: useEnd ? 84 : 12, t: bands.length ? 22 : 10, b: 24 };
  const W = Math.max(240, measured || 640);
  const H = height;
  const x = (t: number) => m.l + ((t - t0) / Math.max(1e-9, t1 - t0)) * (W - m.l - m.r);
  const y = (v: number) => m.t + (1 - v / top) * (H - m.t - m.b);

  const k = Math.min(6, Math.max(2, Math.floor((W - m.l - m.r) / 90)));
  const xticks = Array.from({ length: k + 1 }, (_, i) => t0 + ((t1 - t0) * i) / k);

  const bandAt = (t: number) => bands.find((b) => t >= b.from && t <= b.to);
  const timeLabel = (t: number) => {
    const band = bandAt(t);
    return `${formatX(t)}${band ? ` · ${band.label}` : ""}`;
  };
  const valueText = (v: number) => withUnit(format(v), unit);

  // End labels at least 14px apart, never pushed below the plot.
  const endMarks = (() => {
    if (!useEnd || !n) return [];
    const raw = pts
      .map((p, i) => ({ i, y: y((p[p.length - 1] as Point).v) }))
      .sort((a, b) => a.y - b.y);
    for (let j = 1; j < raw.length; j += 1) {
      const prev = raw[j - 1] as { y: number };
      const cur = raw[j] as { y: number };
      if (cur.y - prev.y < 14) cur.y = prev.y + 14;
    }
    const floor = H - m.b - 4;
    const last = raw[raw.length - 1];
    if (last && last.y > floor) {
      last.y = floor;
      for (let j = raw.length - 2; j >= 0; j -= 1) {
        const cur = raw[j] as { y: number };
        const next = raw[j + 1] as { y: number };
        if (next.y - cur.y < 14) cur.y = next.y - 14;
      }
    }
    return raw;
  })();

  const nearest = (clientX: number) => {
    const r = plotRef.current?.getBoundingClientRect();
    if (!r) return null;
    // The svg scales to the box; map the pointer back into chart units.
    const px = ((clientX - r.left) / Math.max(1, r.width)) * W;
    let best = 0;
    let bd = Number.POSITIVE_INFINITY;
    ts.forEach((t, i) => {
      const d = Math.abs(x(t) - px);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  };

  const onKey = (e: KeyboardEvent) => {
    if (!n) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setHover((h) => Math.min(n - 1, (h ?? -1) + 1));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setHover((h) => Math.max(0, (h ?? n) - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setHover(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setHover(n - 1);
    } else if (e.key === "Escape") {
      setHover(null);
    }
  };

  const summary = `${title || "Chart"}: ${series.map((s) => s.name).join(", ")}${
    n ? `, ${formatX(t0)} to ${formatX(t1)}` : ""
  }`;
  const active = idx !== null && idx !== undefined && idx >= 0 && idx < n ? idx : null;

  let plot: ReactNode;
  if (loading) {
    plot = (
      <div className={STATE} style={{ height: H }} aria-busy="true">
        <Skeleton width="92%" height={H - 40} />
      </div>
    );
  } else if (failed) {
    plot = (
      <div className={STATE} style={{ height: H }}>
        <EmptyState kind="error" compact title="Couldn't load this panel" description={error} />
      </div>
    );
  } else if (empty || !n) {
    plot = (
      <div className={STATE} style={{ height: H }}>
        <EmptyState
          kind="no-data"
          compact
          title={typeof empty === "string" ? empty : "No samples in this range"}
          description={emptyDescription}
        />
      </div>
    );
  } else {
    const at = active !== null ? (ts[active] as number) : null;
    const flip = at !== null && x(at) > W * 0.6;
    plot = (
      <div className="relative min-w-0">
        <div
          ref={plotRef}
          role="img"
          aria-label={summary}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the plot takes focus so the arrow keys move the readout
          tabIndex={0}
          className="rounded-sm focus-visible:outline-offset-2"
          onPointerMove={(e) => setHover(nearest(e.clientX))}
          onPointerLeave={() => setHover(null)}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
        >
          <svg
            width={W}
            height={H}
            viewBox={`0 0 ${W} ${H}`}
            aria-hidden="true"
            className="block w-full overflow-visible"
          >
            {bands.map((b) => {
              const bx = x(b.from);
              const bw = Math.max(0, x(b.to) - bx);
              return (
                <g key={`${b.label}-${b.from}`} data-part="band">
                  <rect
                    x={bx}
                    y={m.t}
                    width={bw}
                    height={H - m.t - m.b}
                    className={
                      b.kind === "fault" ? "fill-chart-2/[0.12]" : "fill-muted opacity-[0.55]"
                    }
                  />
                  {bandLabel(b.label, bw - 8) ? (
                    <text
                      x={bx + 6}
                      y={m.t - 8}
                      data-part="band-label"
                      className="fill-muted-foreground font-mono text-[10px] font-medium tracking-[0.08em]"
                    >
                      {bandLabel(b.label, bw - 8)}
                    </text>
                  ) : null}
                </g>
              );
            })}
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
              {xticks.map((t) => (
                <text key={t} x={x(t)} y={H - 6} textAnchor="middle">
                  {formatX(Math.round(t))}
                </text>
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
            {pts.map((p, i) => (
              <path
                key={series[i]?.name}
                data-part="series"
                d={p
                  .map((d, j) => `${j ? "L" : "M"}${x(d.t).toFixed(1)},${y(d.v).toFixed(1)}`)
                  .join("")}
                className={cn("fill-none", SERIES_STROKE[colors[i] as SeriesColor])}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={SERIES_DASH[colors[i] as SeriesColor]}
              />
            ))}
            {pts.map((p, i) =>
              p.map((d) => (
                <circle
                  key={`${series[i]?.name}-${d.t}`}
                  data-part="sample"
                  cx={x(d.t)}
                  cy={y(d.v)}
                  r={3}
                  strokeWidth={1.5}
                  className={cn("stroke-card", SERIES_FILL[colors[i] as SeriesColor])}
                />
              )),
            )}
            {endMarks.map((e) => (
              <text
                key={series[e.i]?.name}
                data-part="end-label"
                x={W - m.r + 8}
                y={e.y + 4}
                className={cn(
                  "font-mono text-[11px] font-medium",
                  SERIES_FILL[colors[e.i] as SeriesColor],
                )}
              >
                {series[e.i]?.name}
              </text>
            ))}
            {at !== null && active !== null ? (
              <g>
                <line
                  x1={x(at)}
                  x2={x(at)}
                  y1={m.t}
                  y2={H - m.b}
                  className="stroke-muted-foreground"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                {pts.map((p, i) => {
                  const pt = p[active] as Point;
                  return (
                    <circle
                      key={series[i]?.name}
                      cx={x(pt.t)}
                      cy={y(pt.v)}
                      r={4}
                      strokeWidth={2}
                      className={cn("stroke-card", SERIES_FILL[colors[i] as SeriesColor])}
                    />
                  );
                })}
              </g>
            ) : null}
          </svg>
        </div>
        {at !== null && active !== null ? (
          <div
            aria-hidden="true"
            data-part="readout"
            className="pointer-events-none absolute z-popover min-w-[168px] rounded-md border border-border bg-popover px-3 py-2 text-small text-popover-foreground shadow-popover"
            style={{
              top: m.t,
              left: flip ? undefined : `${(((x(at) + 12) / W) * 100).toFixed(2)}%`,
              right: flip ? `${(((W - x(at) + 12) / W) * 100).toFixed(2)}%` : undefined,
            }}
          >
            <div className="mb-1 font-mono text-[11px] text-muted-foreground">{timeLabel(at)}</div>
            {series.map((s, i) => (
              <div key={s.name} className="flex items-center gap-2">
                <Swatch color={colors[i] as SeriesColor} />
                <span>{s.name}</span>
                <span className="ml-auto pl-3 font-mono text-mono-value text-mono">
                  {valueText((pts[i]?.[active] as Point).v)}
                </span>
              </div>
            ))}
          </div>
        ) : null}
        <span className="sr-only" aria-live="polite">
          {at !== null && active !== null
            ? `${timeLabel(at)}: ${series
                .map((s, i) => `${s.name} ${valueText((pts[i]?.[active] as Point).v)}`)
                .join(", ")}`
            : ""}
        </span>
      </div>
    );
  }

  const showLegend = legend ?? (series.length > 1 && !useEnd);
  const head =
    title || subtitle || simulated || actions ? (
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="grid min-w-0 gap-0.5">
          {title ? <h3 className="text-heading text-foreground">{title}</h3> : null}
          {subtitle ? <div className="text-small text-muted-foreground">{subtitle}</div> : null}
        </div>
        {simulated || actions ? (
          <div className="flex items-center gap-2">
            {simulated ? <Badge variant="simulated" /> : null}
            {actions}
          </div>
        ) : null}
      </div>
    ) : null;

  const ready = !loading && !failed && !empty && n > 0;
  const body = (
    <div ref={rootRef} className={cn("grid min-w-0 gap-3", !card && className)}>
      {head}
      {plot}
      {ready ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {showLegend ? <ChartLegend series={series} /> : <span />}
          <Button
            variant="link"
            size="sm"
            aria-expanded={showTable}
            onClick={() => setShowTable((v) => !v)}
          >
            {showTable ? "Hide table" : "View as table"}
          </Button>
        </div>
      ) : null}
      {ready && showTable ? (
        <section
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard
          tabIndex={0}
          aria-label={`${title || "Chart"}, data`}
          className="max-h-60 overflow-auto rounded-md border border-border"
        >
          <table className="w-full border-collapse text-small">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky top-0 border-b border-border bg-surface-sunken px-2 py-1 text-left font-mono text-mono-label text-muted-foreground"
                >
                  Time
                </th>
                {series.map((s) => (
                  <th
                    key={s.name}
                    scope="col"
                    className="sticky top-0 border-b border-border bg-surface-sunken px-2 py-1 text-right font-mono text-mono-label text-muted-foreground"
                  >
                    {s.name}
                    {unit ? ` (${unit})` : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ts.map((t, r) => (
                <tr key={t}>
                  <td className="border-b border-border px-2 py-1 text-left">{timeLabel(t)}</td>
                  {series.map((s, i) => (
                    <td
                      key={s.name}
                      className="border-b border-border px-2 py-1 text-right font-mono text-mono-value text-mono"
                    >
                      {format((pts[i]?.[r] as Point).v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );

  return card ? <Card className={cn("min-w-0 px-5 py-4", className)}>{body}</Card> : body;
}
