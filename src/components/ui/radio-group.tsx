"use client";

import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import * as React from "react";

import { cn } from "@/lib/utils";

export interface RadioOption {
  value: string;
  label: string;
  /** Secondary line under the label. */
  description?: string;
  /** Alias of `description`, kept for older call sites. */
  hint?: string;
  disabled?: boolean;
  /** Show the label verbatim in mono (config values such as `replay`). */
  mono?: boolean;
}

export interface RadioGroupProps
  extends Omit<React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>, "orientation"> {
  /** Options as strings or objects. When provided, items render internally. */
  options?: (string | RadioOption)[];
  /** Lay items out vertically (default) or in a wrapping row. Arrow keys work either way. */
  orientation?: "vertical" | "horizontal";
  /** `card` puts each option in a bordered tile; the chosen tile gets the primary edge. */
  variant?: "default" | "card";
  /** The group's accessible name (`aria-label`). */
  label?: string;
}

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  RadioGroupProps
>(
  (
    {
      className,
      options,
      orientation = "vertical",
      variant = "default",
      label,
      children,
      disabled,
      ...props
    },
    ref,
  ) => {
    const groupId = React.useId();
    return (
      // Orientation is layout only: Radix would otherwise ignore the cross-axis
      // arrows, and a radio group answers all four.
      <RadioGroupPrimitive.Root
        aria-label={label}
        disabled={disabled}
        className={cn(
          orientation === "horizontal" ? "flex flex-wrap gap-x-4 gap-y-2" : "grid gap-2",
          className,
        )}
        {...props}
        ref={ref}
      >
        {options
          ? options.map((opt, i) => {
              const option: RadioOption =
                typeof opt === "string" ? { value: opt, label: opt } : opt;
              const description = option.description ?? option.hint;
              const optionDisabled = disabled || option.disabled;
              const itemId = `${groupId}-${i}`;
              const labelId = `${itemId}-label`;
              const descId = description ? `${itemId}-desc` : undefined;
              return (
                <label
                  key={option.value}
                  htmlFor={itemId}
                  className={cn(
                    "group/radio flex items-start gap-2",
                    variant === "card"
                      ? "rounded-md border border-border-strong p-3 transition-colors duration-fast ease-standard has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary-muted"
                      : "min-h-target",
                    optionDisabled
                      ? "cursor-not-allowed"
                      : cn("cursor-pointer", variant === "card" && "hover:bg-accent"),
                  )}
                >
                  <RadioGroupItem
                    id={itemId}
                    value={option.value}
                    disabled={option.disabled}
                    aria-labelledby={labelId}
                    aria-describedby={descId}
                    className={cn(
                      "mt-0.5",
                      !optionDisabled &&
                        "group-hover/radio:data-[state=unchecked]:border-muted-foreground",
                    )}
                  />
                  <span className="grid gap-0.5">
                    <span
                      id={labelId}
                      className={cn(
                        option.mono ? "font-mono text-mono-value" : "text-body",
                        optionDisabled ? "text-muted-foreground" : "text-foreground",
                      )}
                    >
                      {option.label}
                    </span>
                    {description ? (
                      <span id={descId} className="text-small text-muted-foreground">
                        {description}
                      </span>
                    ) : null}
                  </span>
                </label>
              );
            })
          : children}
      </RadioGroupPrimitive.Root>
    );
  },
);
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        "relative size-4 shrink-0 rounded-full border border-input bg-background transition-colors duration-fast ease-standard before:absolute before:-inset-1 before:content-[''] hover:data-[state=unchecked]:border-muted-foreground focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary",
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="absolute inset-[3px] rounded-full bg-primary" />
    </RadioGroupPrimitive.Item>
  );
});
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

export { RadioGroup, RadioGroupItem };
