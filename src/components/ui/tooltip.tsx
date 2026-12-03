import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import * as React from "react";

import { cn } from "@/lib/utils";

/** The design system's hover delay (Tooltip README: "delay ms 300"). */
const TOOLTIP_DELAY = 300;

const InsideProvider = React.createContext(false);

/** The app's one tooltip provider, mounted at the root. */
function TooltipProvider({
  delayDuration = TOOLTIP_DELAY,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration} {...props}>
      <InsideProvider.Provider value={true}>{children}</InsideProvider.Provider>
    </TooltipPrimitive.Provider>
  );
}

export interface TooltipProps {
  /** A few words. */
  content: React.ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  /** A key cap after the text, e.g. "Esc". */
  shortcut?: string;
  /** Hover delay in ms. Keyboard focus opens it at once. */
  delay?: number;
  /** One focusable element. */
  children: React.ReactElement;
  className?: string;
}

/** The trigger's own name, when it has one in `aria-label`. */
function ariaLabelOf(child: React.ReactElement): unknown {
  return (child.props as { "aria-label"?: unknown })["aria-label"];
}

/**
 * Names or explains a control on hover and on keyboard focus.
 *
 * When the words add to the trigger's name, the trigger gets
 * `aria-describedby`. When they repeat its `aria-label` (an icon button's
 * tooltip), a wrapper span is the Radix trigger instead, so the button is not
 * described by its own name twice.
 */
function Tooltip({
  content,
  side = "top",
  shortcut,
  delay = TOOLTIP_DELAY,
  children,
  className,
}: TooltipProps) {
  const hasProvider = React.useContext(InsideProvider);
  const repeatsLabel = typeof content === "string" && content === ariaLabelOf(children);

  const tooltip = (
    <TooltipPrimitive.Root delayDuration={delay}>
      <TooltipPrimitive.Trigger asChild>
        {repeatsLabel ? <span className="inline-flex">{children}</span> : children}
      </TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className={cn(
            "z-tooltip max-w-60 rounded-md border border-border bg-popover px-2 py-1 text-small text-popover-foreground shadow-popover",
            "animate-in fade-in-0 duration-base ease-out",
            className,
          )}
        >
          {content}
          {shortcut ? (
            <kbd className="ml-1.5 inline-flex h-[18px] items-center rounded-sm border border-border-strong bg-muted px-1 font-mono text-[11px] font-medium leading-4 text-muted-foreground">
              {shortcut}
            </kbd>
          ) : null}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );

  // The app root provides one; isolated renders (tests, stories) get their own.
  return hasProvider ? tooltip : <TooltipProvider>{tooltip}</TooltipProvider>;
}
Tooltip.displayName = "Tooltip";

export { Tooltip, TooltipProvider };
