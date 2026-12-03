import * as HoverCardPrimitive from "@radix-ui/react-hover-card";
import * as React from "react";

import { cn } from "@/lib/utils";

// HoverCard README: opens 400ms after the pointer arrives, closes 150ms after
// it leaves, and opens at once on keyboard focus (Radix alone opens on hover
// only).
const OPEN_DELAY = 400;
const CLOSE_DELAY = 150;

const OpenContext = React.createContext<((open: boolean) => void) | null>(null);

type HoverCardProps = React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Root>;

/** Supplementary detail on hover and on keyboard focus of its trigger. The
 *  wrapper owns the open state, controlled or not, so focus can open it. */
function HoverCard({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  openDelay = OPEN_DELAY,
  closeDelay = CLOSE_DELAY,
  children,
  ...props
}: HoverCardProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );
  return (
    <OpenContext.Provider value={setOpen}>
      <HoverCardPrimitive.Root
        open={open}
        onOpenChange={setOpen}
        openDelay={openDelay}
        closeDelay={closeDelay}
        {...props}
      >
        {children}
      </HoverCardPrimitive.Root>
    </OpenContext.Provider>
  );
}

const HoverCardTrigger = React.forwardRef<
  React.ElementRef<typeof HoverCardPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Trigger>
>(({ onFocus, ...props }, ref) => {
  const setOpen = React.useContext(OpenContext);
  return (
    <HoverCardPrimitive.Trigger
      ref={ref}
      onFocus={(event) => {
        onFocus?.(event);
        if (event.defaultPrevented || !setOpen) return;
        setOpen(true);
        // Radix's own focus handler would schedule another open after
        // openDelay, which reopens the card if Escape closed it meanwhile.
        // It skips itself when the event is marked handled.
        event.preventDefault();
      }}
      {...props}
    />
  );
});
HoverCardTrigger.displayName = "HoverCardTrigger";

const HoverCardContent = React.forwardRef<
  React.ElementRef<typeof HoverCardPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Content>
>(({ className, align = "start", sideOffset = 8, ...props }, ref) => (
  <HoverCardPrimitive.Portal>
    <HoverCardPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "z-popover w-80 rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-popover outline-none",
        "animate-in fade-in-0 slide-in-from-bottom-1 duration-base ease-out",
        className,
      )}
      {...props}
    />
  </HoverCardPrimitive.Portal>
));
HoverCardContent.displayName = "HoverCardContent";

export { HoverCard, HoverCardTrigger, HoverCardContent };
