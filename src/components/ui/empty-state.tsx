import { ChartLine, CircleX, Inbox, type LucideIcon, SearchX } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

export type EmptyStateKind = "empty" | "no-results" | "no-data" | "error";

const GLYPHS: Record<EmptyStateKind, LucideIcon> = {
  empty: Inbox,
  "no-results": SearchX,
  "no-data": ChartLine,
  error: CircleX,
};

export interface EmptyStateProps {
  kind?: EmptyStateKind;
  title: React.ReactNode;
  /** One or two lines. */
  description?: React.ReactNode;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  /** For panels and tables. */
  compact?: boolean;
  /** Overrides the kind's glyph. */
  icon?: LucideIcon;
  className?: string;
}

/** Says what is missing, then what to do about it. */
function EmptyState({
  kind = "empty",
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  icon,
  className,
}: EmptyStateProps) {
  const Glyph = icon ?? GLYPHS[kind];
  const error = kind === "error";
  return (
    <div
      role={error ? "alert" : undefined}
      className={cn(
        "grid justify-items-center gap-2 text-center",
        compact ? "px-4 py-6" : "px-6 py-12",
        className,
      )}
    >
      <div
        className={cn(
          "grid size-10 place-items-center rounded-full",
          error ? "bg-destructive-muted text-destructive" : "bg-muted text-muted-foreground",
        )}
      >
        <Glyph aria-hidden="true" className={compact ? "size-4" : "size-5"} />
      </div>
      <div className="text-label text-foreground">{title}</div>
      {description ? (
        <div className="max-w-[380px] text-small text-muted-foreground">{description}</div>
      ) : null}
      {action || secondaryAction ? (
        <div className="mt-2 flex gap-2">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}

export { EmptyState };
