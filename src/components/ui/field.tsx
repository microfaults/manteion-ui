import { CircleX } from "lucide-react";
import * as React from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface FieldProps {
  /** Sentence case, no colon. */
  label: React.ReactNode;
  /** The control's id when the child has none. */
  htmlFor?: string;
  /** An asterisk on the label and `aria-required` on the control. */
  required?: boolean;
  /** "Optional" after the label. */
  optional?: boolean;
  /** One line under the control. */
  help?: React.ReactNode;
  /** Shown under the control with a circle-x, and sets `aria-invalid`. */
  error?: React.ReactNode;
  /** Horizontal puts the label in a 160px column, for dense settings. */
  orientation?: "vertical" | "horizontal";
  className?: string;
  /** One control. */
  children: React.ReactElement;
}

type ControlProps = {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
  invalid?: boolean;
};

/**
 * A label, one control, then its error and help. Wires the label's `for`,
 * `aria-describedby` (error first, then help), `aria-invalid` and
 * `aria-required` onto the control.
 */
export function Field({
  label,
  htmlFor,
  required,
  optional,
  help,
  error,
  orientation = "vertical",
  className,
  children,
}: FieldProps) {
  const generated = React.useId();
  const child = React.Children.only(children);
  const childProps = child.props as ControlProps;
  const id = childProps.id ?? htmlFor ?? generated;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const hasError = error != null && error !== false && error !== "";
  const describedBy =
    [hasError ? errorId : null, help ? helpId : null, childProps["aria-describedby"]]
      .filter(Boolean)
      .join(" ") || undefined;

  const extra: ControlProps = {
    id,
    "aria-describedby": describedBy,
  };
  if (hasError) extra["aria-invalid"] = true;
  if (required) extra["aria-required"] = true;
  // Components take `invalid` for their red edge; DOM tags would warn on it.
  if (hasError && typeof child.type !== "string") extra.invalid = true;

  const horizontal = orientation === "horizontal";
  return (
    <div
      className={cn(
        "grid min-w-0 gap-1.5",
        horizontal && "grid-cols-[160px_minmax(0,1fr)] items-start gap-x-4",
        className,
      )}
    >
      <Label htmlFor={id} required={required} className={cn(horizontal && "pt-2")}>
        {label}
        {optional ? (
          <span className="text-small font-normal text-muted-foreground">Optional</span>
        ) : null}
      </Label>
      {React.cloneElement(child, extra)}
      {hasError ? (
        <p
          id={errorId}
          className={cn(
            "flex items-start gap-1 text-small text-destructive",
            horizontal && "col-start-2",
          )}
        >
          <CircleX aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
      {help ? (
        <p
          id={helpId}
          className={cn("text-small text-muted-foreground", horizontal && "col-start-2")}
        >
          {help}
        </p>
      ) : null}
    </div>
  );
}
