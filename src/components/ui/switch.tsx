"use client";

import * as SwitchPrimitives from "@radix-ui/react-switch";
import * as React from "react";

import { cn } from "@/lib/utils";

export interface SwitchProps extends React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root> {
  /** `md` 36×20 (default); `sm` 28×16, for table rows. */
  size?: "md" | "sm";
  /** Names the setting, not the state ("Enabled", not "On"). Without it, give `aria-label`. */
  label?: React.ReactNode;
}

/** On or off, applied at once. `className` styles the track. */
const Switch = React.forwardRef<React.ElementRef<typeof SwitchPrimitives.Root>, SwitchProps>(
  ({ className, size = "md", label, id, disabled, ...props }, ref) => {
    const autoId = React.useId();
    const labelled = label != null;
    const switchId = id ?? (labelled ? autoId : undefined);

    const control = (
      <SwitchPrimitives.Root
        id={switchId}
        disabled={disabled}
        className={cn(
          "relative inline-flex shrink-0 cursor-pointer items-center rounded-full bg-input p-0.5 transition-colors duration-fast ease-standard before:absolute before:-inset-0.5 before:content-[''] disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary",
          size === "sm" ? "h-4 w-7" : "h-5 w-9",
          className,
        )}
        {...props}
        ref={ref}
      >
        <SwitchPrimitives.Thumb
          className={cn(
            "pointer-events-none block rounded-full bg-background shadow-sm transition-transform duration-base ease-standard data-[state=unchecked]:translate-x-0",
            size === "sm"
              ? "size-3 data-[state=checked]:translate-x-3"
              : "size-4 data-[state=checked]:translate-x-4",
          )}
        />
      </SwitchPrimitives.Root>
    );

    if (!labelled) {
      return control;
    }

    return (
      <span className="inline-flex min-h-target items-center gap-2">
        {control}
        <label
          htmlFor={switchId}
          className={cn(
            "text-body",
            disabled
              ? "cursor-not-allowed text-muted-foreground"
              : "cursor-pointer text-foreground",
          )}
        >
          {label}
        </label>
      </span>
    );
  },
);
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
