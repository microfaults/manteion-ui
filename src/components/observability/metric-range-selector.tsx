/**
 * MetricRangeSelector: the time window for charts and tiles, plus Live. The
 * ranges are a radio group named "Time range" (each reads "Last 30m"); Live is
 * a toggle button. While live, no range is checked. Hide Live for recorded or
 * simulated data, which is never live.
 */
import { cn } from "@/lib/utils";
import { Play } from "lucide-react";
import { type CSSProperties, type KeyboardEvent, useRef, useState } from "react";

export const RANGE_OPTIONS = ["5m", "15m", "30m", "1h", "6h"] as const;

export interface MetricRangeSelectorProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  options?: readonly string[];
  live?: boolean;
  onLive?: () => void;
  /** Off for recorded data, which is never live. */
  showLive?: boolean;
  className?: string;
  style?: CSSProperties;
}

const ITEM =
  "relative inline-flex h-target items-center gap-1.5 rounded-sm px-2.5 text-small font-medium text-muted-foreground transition-colors duration-fast ease-standard hover:text-foreground focus-visible:outline-offset-0 aria-checked:bg-background aria-checked:text-foreground aria-checked:[box-shadow:inset_0_0_0_1px_var(--input)] aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:[box-shadow:inset_0_0_0_1px_var(--input)] [@media(pointer:coarse)]:min-h-target-touch";

export function MetricRangeSelector({
  value,
  defaultValue = "30m",
  onChange,
  options = RANGE_OPTIONS,
  live = false,
  onLive,
  showLive = true,
  className,
  style,
}: MetricRangeSelectorProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const set = (next: string) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + options.length) % options.length;
    const next = options[n];
    if (next === undefined) return;
    set(next);
    refs.current[n]?.focus();
  };
  // The checked range is the group's tab stop; with none checked, the first.
  const stop = options.includes(current) ? current : options[0];
  return (
    <div
      className={cn("relative inline-flex gap-0.5 rounded-md bg-muted p-0.5", className)}
      style={style}
    >
      <div role="radiogroup" aria-label="Time range" className="contents">
        {options.map((o, i) => (
          <button
            key={o}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            // biome-ignore lint/a11y/useSemanticElements: a segmented control; radio inputs cannot take this look and roving focus
            role="radio"
            aria-checked={!live && current === o}
            tabIndex={o === stop ? 0 : -1}
            className={ITEM}
            onClick={() => set(o)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <span className="sr-only">Last </span>
            {o}
          </button>
        ))}
      </div>
      {showLive ? (
        <>
          <span aria-hidden="true" className="mx-0.5 my-1 w-px bg-border-strong" />
          <button type="button" aria-pressed={live} className={ITEM} onClick={onLive}>
            {live ? (
              <span
                aria-hidden="true"
                className="size-2 shrink-0 animate-pulse rounded-full bg-status-healthy"
              />
            ) : (
              <Play aria-hidden="true" className="size-3 shrink-0" />
            )}
            Live
          </button>
        </>
      ) : null}
    </div>
  );
}
