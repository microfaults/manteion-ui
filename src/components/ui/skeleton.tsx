import * as React from "react";

import { cn } from "@/lib/utils";

export interface SkeletonProps {
  /** CSS length; a number is pixels. */
  width?: number | string;
  height?: number | string;
  /** For avatars and glyph wells. */
  circle?: boolean;
  /** A paragraph of bars; the last is 60% wide. */
  lines?: number;
  /** Space between lines; defaults to 8px. */
  gap?: number | string;
  /** Stays invisible (but keeps its space) for this long, so fast loads
   *  don't flash. */
  delay?: number;
  className?: string;
}

const BAR =
  "relative block overflow-hidden rounded-sm bg-muted after:absolute after:inset-0 after:-translate-x-full after:bg-gradient-to-r after:from-transparent after:via-foreground/[0.07] after:to-transparent after:animate-shimmer";

function useShown(delay: number): boolean {
  const [shown, setShown] = React.useState(delay <= 0);
  React.useEffect(() => {
    if (delay <= 0) {
      setShown(true);
      return;
    }
    const id = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(id);
  }, [delay]);
  return shown;
}

/** A loading placeholder shaped like the content it replaces. Put
 *  `aria-busy="true"` on the region that loads. */
function Skeleton({
  width = "100%",
  height = 12,
  circle = false,
  lines,
  gap,
  delay = 300,
  className,
}: SkeletonProps) {
  const shown = useShown(delay);
  const visibility = shown ? undefined : "invisible";

  if (lines) {
    return (
      <div
        aria-hidden="true"
        className={cn("grid gap-2", visibility, className)}
        style={gap !== undefined ? { gap } : undefined}
      >
        {Array.from({ length: lines }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the bars are identical and never reorder
            key={i}
            className={BAR}
            style={{ width: i === lines - 1 ? "60%" : width, height }}
          />
        ))}
      </div>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(BAR, circle && "rounded-full", visibility, className)}
      style={{ width, height }}
    />
  );
}

export { Skeleton };
