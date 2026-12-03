import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import * as React from "react";

import { IconButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DialogRoot = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const SIZES = {
  sm: "max-w-[400px]",
  md: "max-w-[480px]",
  lg: "max-w-[640px]",
} as const;

type DialogSize = keyof typeof SIZES;

// popover fill, border, shadow-lg, radius-xl, over the backdrop; the whole
// dialog is at most 85vh and its body scrolls (Dialog README, Anatomy).
const CONTENT =
  "fixed left-1/2 top-1/2 z-dialog flex max-h-[85vh] w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border border-border bg-popover text-popover-foreground shadow-lg outline-none animate-in fade-in-0 slide-in-from-bottom-2 duration-slow ease-out";

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-overlay bg-backdrop animate-in fade-in-0 duration-base",
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

/** The close button: last in the DOM (IMPLEMENTATION §7, as shadcn does), so
 *  focus starts on the first field; placed at the top right. */
function CloseButton({ label = "Close" }: { label?: string }) {
  return (
    <DialogPrimitive.Close asChild>
      <IconButton
        icon={X}
        label={label}
        size="sm"
        tooltip={false}
        className="absolute right-3 top-3"
      />
    </DialogPrimitive.Close>
  );
}

/**
 * Radix returns focus to its Trigger on close; dialogs opened from a plain
 * button (no Trigger) would drop focus on the body. Remember what had focus
 * when the dialog opened and return there instead.
 */
function useReturnFocus() {
  const opener = React.useRef<HTMLElement | null>(null);
  const onCloseAutoFocus = React.useCallback((event: Event) => {
    const target = opener.current;
    if (target?.isConnected) {
      event.preventDefault();
      target.focus();
    }
  }, []);
  return { opener, onCloseAutoFocus };
}

/**
 * Records what had focus when the dialog's content mounts. It runs while the
 * content renders, before any field's autoFocus moves focus inside (which
 * also makes Radix skip onOpenAutoFocus), so dialogs that autofocus a field
 * still return focus to their opener.
 */
function CaptureOpener({ into }: { into: React.MutableRefObject<HTMLElement | null> }) {
  React.useState(() => {
    into.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return null;
  });
  return null;
}

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { size?: DialogSize }
>(({ className, children, size = "md", onOpenAutoFocus, onCloseAutoFocus, ...props }, ref) => {
  const returnFocus = useReturnFocus();
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(CONTENT, SIZES[size], "gap-4 overflow-y-auto p-5", className)}
        onOpenAutoFocus={onOpenAutoFocus}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          if (!event.defaultPrevented) returnFocus.onCloseAutoFocus(event);
        }}
        {...props}
      >
        <CaptureOpener into={returnFocus.opener} />
        {children}
        <CloseButton />
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("grid gap-1 pr-8 text-left", className)} {...props} />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse gap-2 border-t border-border pt-3 sm:flex-row sm:justify-end",
      className,
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title ref={ref} className={cn("text-heading", className)} {...props} />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-small text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

/**
 * Flat-API props for the self-composed modal overload (contract navigation/Dialog).
 */
export interface DialogFlatProps {
  open?: boolean;
  /** Escape, the close button and the backdrop call it. */
  onClose?: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Footer content: Cancel (outline), then the primary action. */
  footer?: React.ReactNode;
  /** `sm` 400px · `md` 480px · `lg` 640px. */
  size?: DialogSize;
  /** Dialog width in px; overrides `size`. */
  width?: number;
  /** `alertdialog` for confirmations. */
  role?: "dialog" | "alertdialog";
  /** A selector inside the dialog to focus first; the first field otherwise. */
  initialFocus?: string;
  /** Ids of more elements that describe the dialog, after the description. */
  describedBy?: string;
  /** The close button's name; "Close" by default. */
  closeLabel?: string;
  className?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

/**
 * Root passthrough props — the existing compound API. When only these are
 * passed, Dialog behaves exactly like the Radix Root (compose DialogContent
 * etc. as children).
 */
type DialogRootProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Root>;

type DialogProps = DialogRootProps & DialogFlatProps;

function isFlatDialog(props: DialogProps): boolean {
  return (
    props.title !== undefined ||
    props.description !== undefined ||
    props.footer !== undefined ||
    props.width !== undefined ||
    props.size !== undefined ||
    props.onClose !== undefined ||
    props.style !== undefined
  );
}

/**
 * Modal dialog over the backdrop — create, edit and confirm flows.
 *
 * Overload: when any flat-API prop (title / description / footer / width /
 * size / onClose / style) is present, renders a fully self-composed modal.
 * Otherwise behaves as the Radix Root passthrough so compound call sites that
 * supply DialogContent / DialogHeader / … keep working.
 */
function Dialog(props: DialogProps) {
  const descriptionId = React.useId();
  const returnFocus = useReturnFocus();
  if (!isFlatDialog(props)) {
    const { children, ...rootProps } = props;
    return <DialogRoot {...(rootProps as DialogRootProps)}>{children}</DialogRoot>;
  }

  const {
    open,
    onClose,
    onOpenChange,
    title,
    description,
    footer,
    size = "md",
    width,
    role = "dialog",
    initialFocus,
    describedBy,
    closeLabel,
    className,
    children,
    style,
    ...rootProps
  } = props;

  const handleOpenChange = (next: boolean) => {
    onOpenChange?.(next);
    if (!next) onClose?.();
  };

  // Set explicitly: the description (when there is one) plus any extra ids.
  const ariaDescribedBy =
    [description ? descriptionId : null, describedBy].filter(Boolean).join(" ") || undefined;

  return (
    <DialogRoot open={open} onOpenChange={handleOpenChange} {...(rootProps as DialogRootProps)}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          role={role}
          aria-describedby={ariaDescribedBy}
          onCloseAutoFocus={returnFocus.onCloseAutoFocus}
          onOpenAutoFocus={(event) => {
            if (!initialFocus) return;
            const target = (event.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>(
              initialFocus,
            );
            if (target) {
              event.preventDefault();
              target.focus();
            }
          }}
          style={{ maxWidth: width != null ? `${width}px` : undefined, ...style }}
          className={cn(CONTENT, SIZES[size], className)}
        >
          <CaptureOpener into={returnFocus.opener} />
          {title || description ? (
            <div className="grid gap-1 pb-3 pl-5 pr-12 pt-5 text-left">
              {title ? (
                <DialogPrimitive.Title className="text-heading">{title}</DialogPrimitive.Title>
              ) : null}
              {description ? (
                // A plain element, not Radix's Description: Radix would append
                // its own id after ours and put the warning ahead of it.
                <p id={descriptionId} className="text-small text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>
          ) : null}

          {children != null && children !== false ? (
            <div
              className={cn("min-h-0 overflow-auto px-5 pb-5", title || description ? "" : "pt-5")}
            >
              {children}
            </div>
          ) : null}

          {footer ? (
            <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">
              {footer}
            </div>
          ) : null}

          <CloseButton label={closeLabel} />
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogRoot>
  );
}
Dialog.displayName = "Dialog";

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
