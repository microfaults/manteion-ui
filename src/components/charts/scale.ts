/**
 * Shared scales and formats for the hand-drawn SVG charts (a port of the
 * design system's chart helpers onto token classes). Class names are literal
 * strings in lookup maps so Tailwind finds them.
 */

/** Chart series colour: 1 rate, 2 p99 latency and the fault, 3 success,
 *  4 errors, 5 combined phases, 6 p50 latency. */
export type SeriesColor = 1 | 2 | 3 | 4 | 5 | 6;

/** Series 1 and 2 are solid; from series 3 each has its own dash pattern, so
 *  colour is never the only signal. */
export const SERIES_DASH: Record<SeriesColor, string | undefined> = {
  1: undefined,
  2: undefined,
  3: "6 3",
  4: "2 3",
  5: "8 3 2 3",
  6: "12 4",
};

export const SERIES_STROKE: Record<SeriesColor, string> = {
  1: "stroke-chart-1",
  2: "stroke-chart-2",
  3: "stroke-chart-3",
  4: "stroke-chart-4",
  5: "stroke-chart-5",
  6: "stroke-chart-6",
};

export const SERIES_FILL: Record<SeriesColor, string> = {
  1: "fill-chart-1",
  2: "fill-chart-2",
  3: "fill-chart-3",
  4: "fill-chart-4",
  5: "fill-chart-5",
  6: "fill-chart-6",
};

/** Sparkline areas: the series colour at 14%. Decorative fill only. */
export const SERIES_AREA: Record<SeriesColor, string> = {
  1: "fill-chart-1/[0.14]",
  2: "fill-chart-2/[0.14]",
  3: "fill-chart-3/[0.14]",
  4: "fill-chart-4/[0.14]",
  5: "fill-chart-5/[0.14]",
  6: "fill-chart-6/[0.14]",
};

/** A colour for the series at `index` when it names none. */
export function seriesColor(color: SeriesColor | undefined, index: number): SeriesColor {
  return color ?? (((((index % 6) + 6) % 6) + 1) as SeriesColor);
}

function niceStep(range: number, count: number): number {
  const raw = range / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

/** Round ticks from zero up to at least `max`: the y axis always starts at 0. */
export function niceTicks(max: number, count = 4): { ticks: number[]; top: number } {
  const step = niceStep(max, count);
  const top = Math.ceil(max / step) * step || step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(+v.toFixed(6));
  return { ticks, top };
}

/** An axis tick at its exact value (at most two decimals), so a 0.25 step
 *  never reads "0.3". */
export function formatTick(v: number): string {
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/** A measured value at the precision it was recorded with: integers as they
 *  are, anything else to one decimal. 364.9 never becomes 365. */
export function formatValue(v: number): string {
  return Number.isInteger(v)
    ? v.toLocaleString("en-US")
    : v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** "10.5 ms", "0.31%", "3": a percent sign attaches, other units follow a space. */
export function withUnit(text: string, unit?: string): string {
  if (!unit) return text;
  return unit === "%" ? `${text}%` : `${text} ${unit}`;
}

/** Shorten a label to about `px` wide (6.4 px a character at 11 px), never
 *  below four characters; the full text stays in the accessible name. */
export function fitLabel(text: string, px: number): string {
  const max = Math.max(4, Math.floor(px / 6.4));
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
