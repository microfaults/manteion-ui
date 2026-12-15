/**
 * A small line with a soft area for a tile. Decorative: the tile's value
 * carries the meaning, so the svg is hidden from assistive tech.
 */
import {
  SERIES_AREA,
  SERIES_FILL,
  SERIES_STROKE,
  type SeriesColor,
} from "@/components/charts/scale";
import { useElementWidth } from "@/lib/use-element-width";
import { cn } from "@/lib/utils";

export interface SparklineProps {
  data: readonly number[];
  /** Pixels; default 36. */
  height?: number;
  series?: SeriesColor;
  area?: boolean;
  className?: string;
}

const PAD = 3;

export function Sparkline({
  data,
  height = 36,
  series = 1,
  area = true,
  className,
}: SparklineProps) {
  const [ref, measured] = useElementWidth<SVGSVGElement>();
  const w = measured || 200;
  const svgClass = cn("block w-full overflow-visible", className);
  const values = data.filter((v) => Number.isFinite(v));
  if (!values.length) {
    return <svg ref={ref} className={svgClass} style={{ height }} aria-hidden="true" />;
  }
  const max = Math.max(...values);
  const min = Math.min(...values);
  const x = (i: number) => (i / Math.max(1, values.length - 1)) * (w - PAD * 2) + PAD;
  const y = (v: number) => PAD + (1 - (v - min) / Math.max(1e-9, max - min)) * (height - PAD * 2);
  const line = values
    .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join("");
  const last = values.length - 1;
  return (
    <svg
      ref={ref}
      className={svgClass}
      style={{ height }}
      viewBox={`0 0 ${w} ${height}`}
      aria-hidden="true"
    >
      {area ? (
        <path
          d={`${line}L${x(last).toFixed(1)},${height}L${x(0).toFixed(1)},${height}Z`}
          className={cn("stroke-none", SERIES_AREA[series])}
        />
      ) : null}
      <path
        d={line}
        data-part="line"
        className={cn("fill-none", SERIES_STROKE[series])}
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        data-part="dot"
        cx={x(last)}
        cy={y(values[last] as number)}
        r={2.5}
        className={SERIES_FILL[series]}
      />
    </svg>
  );
}
