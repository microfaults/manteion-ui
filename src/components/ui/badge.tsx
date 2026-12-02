import { type VariantProps, cva } from "class-variance-authority";
import type * as React from "react";

import { StatusGlyph, type StatusTone } from "@/components/status-glyph";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground shadow",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        destructive: "border-transparent bg-destructive text-destructive-foreground shadow",
        outline: "text-foreground",
        // Status variants: the *-muted tint, the status colour for the word and
        // the status glyph (rendered below), never colour alone.
        "status-healthy": "border-transparent bg-status-healthy-muted text-status-healthy",
        "status-degraded": "border-transparent bg-status-degraded-muted text-status-degraded",
        "status-down": "border-transparent bg-status-down-muted text-status-down",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

/** Status variants always lead with their glyph. */
const statusTones: Partial<
  Record<NonNullable<VariantProps<typeof badgeVariants>["variant"]>, StatusTone>
> = {
  "status-healthy": "healthy",
  "status-degraded": "degraded",
  "status-down": "down",
};

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  /** Render a leading dot in the text colour. Status variants ignore it: they
   *  always show their status glyph instead. */
  dot?: boolean;
}

function Badge({ className, variant, dot, children, ...props }: BadgeProps) {
  const tone = variant ? statusTones[variant] : undefined;
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {tone ? (
        <StatusGlyph tone={tone} />
      ) : dot ? (
        <span aria-hidden className="inline-block size-1.5 shrink-0 rounded-full bg-current" />
      ) : null}
      {children}
    </span>
  );
}

export { Badge, badgeVariants };
