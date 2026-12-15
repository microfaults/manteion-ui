import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge only knows Tailwind's default keys: without this it reads a
// new size key such as text-mono-label as a text colour and drops it next to
// text-muted-foreground. Keep these lists in sync with the non-colour keys in
// tailwind.config.ts.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: [
        "control-sm",
        "control-md",
        "control-lg",
        "target",
        "target-touch",
        "row",
        "row-compact",
        "sidebar",
        "rail",
        "topbar",
        "panel",
      ],
    },
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "title",
            "heading",
            "body",
            "label",
            "small",
            "mono-value",
            "mono-label",
          ],
        },
      ],
      shadow: [{ shadow: ["popover", "edge"] }],
      z: [
        {
          z: [
            "base",
            "sticky",
            "header",
            "drawer",
            "overlay",
            "dialog",
            "popover",
            "toast",
            "tooltip",
          ],
        },
      ],
      duration: [{ duration: ["fast", "base", "slow"] }],
      ease: [{ ease: ["standard"] }],
      animate: [{ animate: ["shimmer"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Cut a long value in the middle, keeping both ends:
 *  middle("exp-4f2a1c9e", 9) → "exp-…1c9e". Values at or under `max`, or
 *  with no `max`, come back unchanged. */
export function middle(value: string, max?: number): string {
  if (!max || value.length <= max) return value;
  const keep = max - 1;
  const head = Math.ceil(keep / 2);
  const tail = Math.floor(keep / 2);
  return `${value.slice(0, head)}…${value.slice(value.length - tail)}`;
}

/** Format a count + noun. 1 → "1 rule", 2 → "2 rules". */
export function pluralize(count: number, singular: string, plural?: string): string {
  if (count === 1) return `1 ${singular}`;
  return `${count.toLocaleString()} ${plural ?? `${singular}s`}`;
}

/** Count + noun + optional verb, design-system style:
 *  plural(0, "rule", "uses this", "use this") → "No rules use this",
 *  plural(1, …) → "1 rule uses this", plural(3, …) → "3 rules use this".
 *  `noun` is a singular, or a [singular, plural] pair for irregular plurals. */
export function plural(
  n: number,
  noun: string | readonly [string, string],
  verbOne?: string,
  verbMany?: string,
): string {
  const [one, many] = typeof noun === "string" ? [noun, `${noun}s`] : noun;
  const tail = (verb: string | undefined) => (verb ? ` ${verb}` : "");
  if (n === 0) return `No ${many}${tail(verbMany)}`;
  if (n === 1) return `1 ${one}${tail(verbOne)}`;
  return `${n.toLocaleString("en-US")} ${many}${tail(verbMany)}`;
}

/** Microseconds as a latency, design-system style: a space before the unit,
 *  one decimal in ms, seconds from 1000 ms, whole µs below 1 ms:
 *  850 → "850 µs", 10_500 → "10.5 ms", 1_250_000 → "1.3 s". */
export function formatLatencyUs(us: number | null | undefined): string {
  if (us == null || !Number.isFinite(us)) return "—";
  if (us < 1000) return `${Math.round(us)} µs`;
  const { value, unit } = formatLatencyMs(us / 1000);
  return `${value} ${unit}`;
}

/** Milliseconds as a short duration: "18 s", "4 min 12 s", "1 h 12 min". */
export function formatDurationMs(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return "—";
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const rs = s % 60;
  if (m < 60) return rs ? `${m} min ${rs} s` : `${m} min`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm ? `${h} h ${rm} min` : `${h} h`;
}

/** A count with comma separators: 2495 → "2,495"; "—" for no value. */
export function formatInteger(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return Math.round(n).toLocaleString("en-US");
}

/** A measured request rate, design-system style: whole numbers, "req/s".
 *  6.8 → "7 req/s"; "—" for no value. */
export function formatRate(perSecond: number | null | undefined): string {
  if (perSecond == null || !Number.isFinite(perSecond)) return "—";
  return `${Math.round(perSecond).toLocaleString("en-US")} req/s`;
}

/** Bytes → short human string: "0 B", "184 B", "1.2 KB", "43 KB". */
export function formatBytes(n: number | null | undefined): string {
  if (!n || n <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  const v = n / 1024 ** i;
  return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

/** TTL seconds → human string; 0 / null means no expiry. */
export function formatTtl(ttlS: number | null | undefined): string {
  if (!ttlS || ttlS <= 0) return "no expiry";
  if (ttlS % 86400 === 0) return `${ttlS / 86400}d`;
  if (ttlS % 3600 === 0) return `${ttlS / 3600}h`;
  if (ttlS % 60 === 0) return `${ttlS / 60}m`;
  return `${ttlS}s`;
}

/** Ages below this read "just now" rather than "0s ago" (design system
 *  README, Content: Recent time). */
const JUST_NOW_MS = 10_000;

/** Relative "N minutes ago" style timestamp: "just now" under 10 s (and for
 *  future times), then "45 s ago", "12 min ago", "3 h ago", "2 d ago". */
export function formatRelative(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return "—";
  const ms = now - new Date(iso).getTime();
  if (ms < JUST_NOW_MS) return "just now";
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s} s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return `${d} d ago`;
}

/** Compact count for stat cards: 950 → "950", 43_400 → "43.4k", 2_100_000 → "2.1M". */
export function formatCount(n: number | null | undefined): string {
  if (n == null) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

/** Formats a finite number; "—" for null, undefined, NaN or an infinity
 *  (Prometheus answers NaN for a quantile over an empty window). */
export function formatFinite(
  value: number | null | undefined,
  format: (v: number) => string,
): string {
  return value != null && Number.isFinite(value) ? format(value) : "—";
}

/** A percentage, design-system style: no space; two decimals below 1%, one
 *  below 10%, none above. 0 → "0.00%", 1.43 → "1.4%", 91.4 → "91%". */
export function formatPercent(pct: number): string {
  const abs = Math.abs(pct);
  const digits = abs < 1 ? 2 : abs < 10 ? 1 : 0;
  return `${pct.toFixed(digits)}%`;
}

/** A latency in milliseconds to one decimal, switching to seconds at
 *  1000 ms: 148.26 → { "148.3", "ms" }, 1234 → { "1.2", "s" }. */
export function formatLatencyMs(ms: number): { value: string; unit: "ms" | "s" } {
  if (Math.abs(ms) >= 1000) return { value: (ms / 1000).toFixed(1), unit: "s" };
  return { value: ms.toFixed(1), unit: "ms" };
}
