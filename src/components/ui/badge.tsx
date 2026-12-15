import { type VariantProps, cva } from "class-variance-authority";
import type { LucideIcon } from "lucide-react";
import type * as React from "react";

import { StatusPill } from "@/components/status-pill";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-sm border border-transparent px-1.5 align-middle text-small font-medium [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        neutral: "bg-muted text-foreground",
        outline: "border-border-strong text-muted-foreground",
        primary: "bg-primary-muted text-primary",
        destructive: "bg-destructive-muted text-destructive",
        count:
          "min-w-5 justify-center rounded-full bg-muted px-1 font-mono text-[11px] font-medium leading-4 text-muted-foreground",
        simulated: "border-border-strong text-muted-foreground",
        // shadcn's names, kept for call sites: default is primary,
        // secondary is neutral.
        default: "bg-primary-muted text-primary",
        secondary: "bg-muted text-foreground",
      },
      mono: {
        true: "font-mono text-[11px]",
        false: "",
      },
    },
    defaultVariants: {
      variant: "neutral",
      mono: false,
    },
  },
);

type StatusVariant = "status-healthy" | "status-degraded" | "status-down" | "status-unknown";

const STATUS_KIND = {
  "status-healthy": "healthy",
  "status-degraded": "degraded",
  "status-down": "down",
  "status-unknown": "unknown",
} as const;

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]> | StatusVariant;

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant | null;
  /** For values and ids. */
  mono?: boolean;
  /** A 12px icon before the text. */
  icon?: LucideIcon;
}

function isStatus(variant: BadgeProps["variant"]): variant is StatusVariant {
  return variant != null && variant in STATUS_KIND;
}

/** Short text, read in place. Status variants render a StatusPill: glyph and
 *  word. */
function Badge({ className, variant, mono, icon: Icon, children, ...props }: BadgeProps) {
  if (isStatus(variant)) {
    return (
      <StatusPill
        {...props}
        kind={STATUS_KIND[variant]}
        label={children ?? undefined}
        className={className}
      />
    );
  }
  return (
    <span className={cn(badgeVariants({ variant, mono }), className)} {...props}>
      {Icon ? <Icon aria-hidden="true" /> : null}
      {children ?? (variant === "simulated" ? "Simulated" : null)}
    </span>
  );
}

export { Badge, badgeVariants };
