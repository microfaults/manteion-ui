import { Slot } from "@radix-ui/react-slot";
import { type VariantProps, cva } from "class-variance-authority";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import * as React from "react";

import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// Focus comes from the base layer's :focus-visible outline (2px ring, offset
// 2px), so no ring classes here.
const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md border border-transparent text-label no-underline transition-colors duration-fast ease-standard disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-busy:cursor-progress [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [@media(pointer:coarse)]:min-h-target-touch",
  {
    variants: {
      variant: {
        // `default` is the codebase's shadcn name for `primary`.
        primary:
          "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover active:bg-primary-active",
        default:
          "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover active:bg-primary-active",
        secondary:
          "border-border bg-secondary text-secondary-foreground hover:bg-accent active:bg-muted",
        // border-strong, not input: input is the 3:1 edge of form controls.
        outline: "border-border-strong text-foreground hover:bg-accent active:bg-secondary",
        ghost: "text-foreground hover:bg-accent hover:text-accent-foreground active:bg-secondary",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive-hover active:bg-destructive-active",
        link: "h-auto border-0 p-0 text-primary underline decoration-1 underline-offset-4 hover:decoration-2",
      },
      size: {
        xs: "h-target gap-1 px-2 text-small font-medium [&_svg]:size-3.5",
        sm: "h-control-sm gap-1 px-3 text-small font-medium [&_svg]:size-3.5",
        // `default` is accepted as `md`.
        md: "h-control-md px-4",
        default: "h-control-md px-4",
        lg: "h-control-lg px-5",
        icon: "size-control-md p-0 [@media(pointer:coarse)]:min-w-target-touch",
      },
    },
    compoundVariants: [{ variant: "link", className: "h-auto p-0" }],
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Icon element rendered before the label (e.g. a lucide <Plus/>). */
  leadingIcon?: React.ReactNode;
  /** Icon element rendered after the label. */
  trailingIcon?: React.ReactNode;
  /** A spinner replaces the leading icon, the label stays and clicks are
   *  ignored; the button stays focusable and reads as busy. */
  loading?: boolean;
  /** Renders an `<a>` with button styling, for "Open in …" actions. */
  href?: string;
  target?: string;
  rel?: string;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      leadingIcon,
      trailingIcon,
      loading = false,
      href,
      target,
      rel,
      type,
      disabled,
      onClick,
      children,
      ...props
    },
    ref,
  ) => {
    const classes = cn(buttonVariants({ variant, size, className }));
    // Slot requires a single child, so icons are only injected on the plain
    // paths. When asChild is used, render children as-is.
    if (asChild) {
      return (
        <Slot className={classes} ref={ref} onClick={onClick} {...props}>
          {children}
        </Slot>
      );
    }
    const lead = loading ? (
      <LoaderCircle aria-hidden="true" className="animate-spin" />
    ) : leadingIcon ? (
      <span className="inline-flex shrink-0">{leadingIcon}</span>
    ) : null;
    const content = (
      <>
        {lead}
        {children}
        {trailingIcon ? <span className="inline-flex shrink-0">{trailingIcon}</span> : null}
      </>
    );

    if (href !== undefined) {
      const anchorProps = props as unknown as React.AnchorHTMLAttributes<HTMLAnchorElement>;
      return (
        <a
          {...anchorProps}
          ref={ref as unknown as React.Ref<HTMLAnchorElement>}
          href={disabled ? undefined : href}
          target={target}
          rel={rel ?? (target === "_blank" ? "noreferrer" : undefined)}
          aria-disabled={disabled || loading || undefined}
          aria-busy={loading || undefined}
          className={classes}
          onClick={(event) => {
            if (disabled || loading) {
              event.preventDefault();
              return;
            }
            onClick?.(event as unknown as React.MouseEvent<HTMLButtonElement>);
          }}
        >
          {content}
        </a>
      );
    }

    return (
      <button
        ref={ref}
        type={type ?? "button"}
        disabled={disabled}
        aria-busy={loading || undefined}
        aria-disabled={loading || undefined}
        className={classes}
        onClick={(event) => {
          if (loading) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
        }}
        {...props}
      >
        {content}
      </button>
    );
  },
);
Button.displayName = "Button";

type IconButtonSize = "xs" | "sm" | "md";

const iconButtonSizes: Record<IconButtonSize, string> = {
  md: "size-control-md",
  sm: "size-control-sm [&_svg]:size-3.5",
  xs: "size-target [&_svg]:size-3.5",
};

export interface IconButtonProps
  extends Omit<ButtonProps, "size" | "children" | "leadingIcon" | "trailingIcon" | "asChild"> {
  icon: LucideIcon;
  /** The accessible name and the tooltip's words. */
  label: string;
  variant?: ButtonVariant;
  size?: IconButtonSize;
  /** A key cap in the tooltip, e.g. "Esc". */
  shortcut?: string;
  /** Turn off only where the label is visible next to it. */
  tooltip?: boolean;
  tooltipSide?: "top" | "right" | "bottom" | "left";
}

/** A square, icon-only Button that always carries a label, shown as a
 *  tooltip with the same words. */
const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      icon: Icon,
      label,
      variant = "ghost",
      size = "md",
      shortcut,
      tooltip = true,
      tooltipSide = "top",
      className,
      ...props
    },
    ref,
  ) => {
    const button = (
      <Button
        ref={ref}
        variant={variant}
        aria-label={label}
        className={cn(
          "shrink-0 p-0",
          iconButtonSizes[size],
          // Below the nav breakpoint and on coarse pointers, a 44px target.
          "max-nav:min-h-target-touch max-nav:min-w-target-touch [@media(pointer:coarse)]:min-h-target-touch [@media(pointer:coarse)]:min-w-target-touch",
          className,
        )}
        {...props}
      >
        <Icon aria-hidden="true" />
      </Button>
    );
    if (!tooltip) return button;
    return (
      <Tooltip content={label} side={tooltipSide} shortcut={shortcut}>
        {button}
      </Tooltip>
    );
  },
);
IconButton.displayName = "IconButton";

export { Button, IconButton, buttonVariants };
