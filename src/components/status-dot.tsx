import type * as React from "react";

import { cn } from "@/lib/utils";

export type StatusKind =
  | "healthy"
  | "degraded"
  | "down"
  | "unknown"
  | "complete"
  | "running"
  | "stopped";

const statusClasses: Record<StatusKind, string> = {
  healthy: "bg-status-healthy",
  complete: "bg-status-healthy",
  degraded: "bg-status-degraded",
  down: "bg-status-down",
  unknown: "bg-status-unknown",
  stopped: "bg-status-unknown",
  running: "bg-primary",
};

const WORDS: Record<StatusKind, string> = {
  healthy: "Healthy",
  degraded: "Degraded",
  down: "Down",
  unknown: "Unknown",
  complete: "Complete",
  running: "Running",
  stopped: "Stopped",
};

export interface StatusDotProps {
  status?: StatusKind;
  /** The word beside the dot; the status's word by default. `false` hides it
   *  and names the dot instead (`role="img"`): never a bare dot. */
  label?: React.ReactNode | false;
  /** For live and running; holds still under reduced motion. */
  pulse?: boolean;
  /** `small` label text. */
  small?: boolean;
  /** Diameter in px. Defaults to 8. */
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function StatusDot({
  status = "unknown",
  label,
  pulse,
  small,
  size = 8,
  className,
  style,
}: StatusDotProps) {
  const hidden = label === false;
  const word = WORDS[status];
  return (
    <span
      className={cn("inline-flex items-center gap-2", className)}
      style={style}
      {...(hidden ? { role: "img", "aria-label": word } : {})}
    >
      <span
        aria-hidden
        className={cn(
          "inline-block shrink-0 rounded-full",
          statusClasses[status],
          pulse && "animate-pulse",
        )}
        style={{ width: size, height: size }}
      />
      {hidden ? null : (
        <span className={cn(small ? "text-small" : "text-body", "text-foreground")}>
          {label ?? word}
        </span>
      )}
    </span>
  );
}
