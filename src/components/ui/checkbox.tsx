"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check, Minus } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

export interface CheckboxProps
  extends Omit<React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>, "onCheckedChange"> {
  /** Called with the new state; an indeterminate box reports `true` when clicked. */
  onCheckedChange?: (checked: boolean) => void;
  /** Inline label to the right of the box. Without one, give `aria-label`. */
  label?: React.ReactNode;
  /** Secondary line under the label, wired as the box's accessible description. */
  description?: React.ReactNode;
  /** Some, not all, rows selected: shows a minus and reports `aria-checked="mixed"`. */
  indeterminate?: boolean;
  /** Marks the box invalid: destructive border and `aria-invalid`. */
  invalid?: boolean;
}

/** Square checkbox. `className` styles the box; the labelled row wraps it. */
const Checkbox = React.forwardRef<React.ElementRef<typeof CheckboxPrimitive.Root>, CheckboxProps>(
  (
    {
      className,
      label,
      description,
      indeterminate = false,
      invalid = false,
      id,
      checked,
      disabled,
      onCheckedChange,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) => {
    const autoId = React.useId();
    const labelled = label != null;
    const boxId = id ?? (labelled ? `${autoId}-box` : undefined);
    const descId = labelled && description != null ? `${autoId}-desc` : undefined;
    const ariaDescribedBy = [describedBy, descId].filter(Boolean).join(" ") || undefined;

    const box = (
      <CheckboxPrimitive.Root
        ref={ref}
        id={boxId}
        checked={indeterminate ? "indeterminate" : checked}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={ariaDescribedBy}
        onCheckedChange={(state) => onCheckedChange?.(state === true)}
        className={cn(
          "relative grid size-4 shrink-0 place-items-center rounded-sm border border-input bg-background text-primary-foreground transition-colors duration-fast ease-standard before:absolute before:-inset-1 before:content-[''] focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50",
          invalid
            ? "border-destructive data-[state=checked]:bg-primary data-[state=indeterminate]:bg-primary"
            : "hover:data-[state=unchecked]:border-muted-foreground group-hover/check:data-[state=unchecked]:border-muted-foreground data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary",
          labelled && "mt-0.5",
          className,
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
          {indeterminate ? (
            <Minus aria-hidden="true" className="size-3" strokeWidth={3} />
          ) : (
            <Check aria-hidden="true" className="size-3" strokeWidth={3} />
          )}
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
    );

    if (!labelled) {
      return box;
    }

    return (
      <span
        className={cn(
          "group/check inline-flex min-h-target items-start gap-2",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
        )}
      >
        {box}
        <span className="grid gap-0.5">
          <label
            htmlFor={boxId}
            className={cn(
              "text-body",
              disabled
                ? "cursor-not-allowed text-muted-foreground"
                : "cursor-pointer text-foreground",
            )}
          >
            {label}
          </label>
          {description != null ? (
            <span id={descId} className="text-small text-muted-foreground">
              {description}
            </span>
          ) : null}
        </span>
      </span>
    );
  },
);
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
