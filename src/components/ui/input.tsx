import { type LucideIcon, X } from "lucide-react";
import * as React from "react";

import { IconButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface InputProps extends Omit<React.ComponentProps<"input">, "size"> {
  /** Destructive edge and `aria-invalid`. */
  invalid?: boolean;
  /** JetBrains Mono — for ids, latencies, rule names, durations. */
  mono?: boolean;
  /** `sm` (28px) in toolbars and compact panels. */
  size?: "md" | "sm";
  leadingIcon?: LucideIcon;
  /** A "Clear" button while the value is not empty. */
  clearable?: boolean;
  onClear?: () => void;
}

// Read-only fields sit on the sunken well (reference CSS .m-input:read-only).
const inputClasses =
  "block w-full rounded-md border border-input bg-background text-body text-foreground placeholder:text-muted-foreground transition-colors duration-fast ease-standard hover:border-muted-foreground focus-visible:border-ring focus-visible:outline-offset-1 aria-[invalid=true]:border-destructive read-only:bg-surface-sunken disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50 file:border-0 file:bg-transparent file:text-label file:text-foreground";

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      invalid,
      mono,
      size = "md",
      leadingIcon: Lead,
      clearable,
      onClear,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const sm = size === "sm";
    const showClear =
      clearable && props.value !== undefined && props.value !== null && String(props.value) !== "";
    const input = (
      <input
        type={type}
        aria-invalid={invalid ? true : ariaInvalid}
        className={cn(
          inputClasses,
          sm ? "h-control-sm px-2" : "h-control-md px-3",
          mono && "font-mono text-mono-value text-mono",
          Lead && (sm ? "pl-7" : "pl-8"),
          clearable && "pr-8",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
    if (!Lead && !clearable) return input;
    return (
      <div className="relative flex w-full items-center">
        {input}
        {Lead ? (
          <Lead
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute text-muted-foreground",
              sm ? "left-2 size-3.5" : "left-2.5 size-4",
            )}
          />
        ) : null}
        {showClear ? (
          <IconButton
            icon={X}
            label="Clear"
            size="xs"
            tooltip={false}
            className="absolute right-1 max-nav:min-h-0 max-nav:min-w-0"
            onClick={onClear}
          />
        ) : null}
      </div>
    );
  },
);
Input.displayName = "Input";

export { Input };
