import * as LabelPrimitive from "@radix-ui/react-label";
import * as React from "react";

import { cn } from "@/lib/utils";

export interface LabelProps extends React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> {
  /** Adds a muted asterisk, hidden from screen readers: the control carries
   *  `aria-required`. */
  required?: boolean;
  /** Muted trailing hint, e.g. "optional". */
  hint?: React.ReactNode;
}

const Label = React.forwardRef<React.ElementRef<typeof LabelPrimitive.Root>, LabelProps>(
  ({ className, children, required, hint, ...props }, ref) => (
    <LabelPrimitive.Root
      ref={ref}
      className={cn("inline-flex items-baseline gap-1 text-label text-foreground", className)}
      {...props}
    >
      {children}
      {required ? (
        <span aria-hidden="true" className="text-muted-foreground">
          *
        </span>
      ) : null}
      {hint ? <span className="text-small font-normal text-muted-foreground">{hint}</span> : null}
    </LabelPrimitive.Root>
  ),
);
Label.displayName = LabelPrimitive.Root.displayName;

export { Label };
