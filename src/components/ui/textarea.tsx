import * as React from "react";

import { cn } from "@/lib/utils";

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  /** Destructive edge and `aria-invalid`. */
  invalid?: boolean;
  /** JetBrains Mono on the sunken well (default true) — for rule JSON, DSL,
   *  rego. Pass false for prose. */
  mono?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, mono = true, spellCheck, "aria-invalid": ariaInvalid, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        aria-invalid={invalid ? true : ariaInvalid}
        spellCheck={mono ? false : spellCheck}
        className={cn(
          "block min-h-[88px] w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-body text-foreground placeholder:text-muted-foreground transition-colors duration-fast ease-standard hover:border-muted-foreground focus-visible:border-ring focus-visible:outline-offset-1 aria-[invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
          mono && "bg-surface-sunken font-mono text-mono-value text-mono [tab-size:2]",
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
