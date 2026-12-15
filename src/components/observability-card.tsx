// Former names, kept so older call sites keep rendering: ObservabilityCard is
// a SparklineTile and MiniBars is a Sparkline. New work uses those directly.

import type { SeriesColor as ChartSeries } from "@/components/charts/scale";
import { Sparkline } from "@/components/charts/sparkline";
import { GrafanaButton } from "@/components/observability/grafana-button";
import { SparklineTile } from "@/components/sparkline-tile";
import type { TimeSeriesPoint } from "@/lib/prometheus";

/** Named series colours, mapped onto the chart-1..6 tokens. */
export type SeriesColor = "blue" | "red" | "green" | "amber" | "purple" | "teal";

const SERIES_BY_COLOR: Record<SeriesColor, ChartSeries> = {
  blue: 1,
  red: 2,
  green: 3,
  amber: 4,
  purple: 5,
  teal: 6,
};

/** Accept either raw numbers or {value} points and normalise to numbers. */
function toTrendNumbers(trend: number[] | TimeSeriesPoint[] | undefined): number[] {
  if (!trend?.length) return [];
  return (trend as Array<number | TimeSeriesPoint>).map((p) =>
    typeof p === "number" ? p : p.value,
  );
}

export interface ObservabilityCardProps {
  title: string;
  /** Context line, e.g. "checkout workflow · last 30m". */
  subtitle: string;
  value: string;
  /** Optional trailing qualifier, joined to the subtitle. */
  valueHint?: string;
  trend?: number[] | TimeSeriesPoint[];
  color?: SeriesColor;
  /** @deprecated Accepted and ignored. */
  trendClassName?: string;
  grafanaUrl?: string;
  simulated?: boolean;
  style?: React.CSSProperties;
}

export function ObservabilityCard({
  title,
  subtitle,
  value,
  valueHint,
  trend,
  color = "blue",
  grafanaUrl,
  simulated,
  style,
}: ObservabilityCardProps) {
  return (
    <SparklineTile
      label={title}
      value={value}
      data={toTrendNumbers(trend)}
      series={SERIES_BY_COLOR[color]}
      simulated={simulated}
      footer={[subtitle, valueHint].filter(Boolean).join(" · ")}
      style={style}
      action={grafanaUrl ? <GrafanaButton href={grafanaUrl} /> : null}
    />
  );
}

export interface MiniBarsProps {
  trend?: number[] | TimeSeriesPoint[];
  color?: SeriesColor;
  /** Pixels; default 36. */
  height?: number;
  /** @deprecated Accepted and ignored. */
  trendClassName?: string;
}

export function MiniBars({ trend, color = "blue", height }: MiniBarsProps) {
  return <Sparkline data={toTrendNumbers(trend)} series={SERIES_BY_COLOR[color]} height={height} />;
}
