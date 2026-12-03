import { createLink } from "@tanstack/react-router";
import { type VariantProps, cva } from "class-variance-authority";
import { ArrowRight, ExternalLink } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

// Inline links stay underlined so colour is not the only cue (Link README).
const linkVariants = cva("", {
  variants: {
    variant: {
      inline: "text-primary underline decoration-1 underline-offset-4 hover:decoration-2",
      standalone:
        "inline-flex items-center gap-1 text-label text-primary no-underline hover:underline [&_svg]:size-3.5 [&_svg]:shrink-0",
      muted:
        "text-muted-foreground underline decoration-1 underline-offset-4 hover:text-foreground",
    },
  },
  defaultVariants: { variant: "inline" },
});

type LinkVariant = NonNullable<VariantProps<typeof linkVariants>["variant"]>;

interface LinkExtras {
  variant?: LinkVariant;
  /** A trailing arrow, for "View all →". */
  arrow?: boolean;
  /** Opens a new tab and says so to screen readers. */
  external?: boolean;
}

export interface TextLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement>, LinkExtras {
  href: string;
}

function linkChildren(children: React.ReactNode, arrow?: boolean, external?: boolean) {
  return (
    <>
      {children}
      {arrow ? <ArrowRight aria-hidden="true" /> : null}
      {external ? (
        <>
          <ExternalLink aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </>
      ) : null}
    </>
  );
}

/** A plain `<a href>`: outside links, and places rendered without a router. */
const TextLink = React.forwardRef<HTMLAnchorElement, TextLinkProps>(
  ({ variant, arrow, external, className, children, target, rel, ...props }, ref) => (
    <a
      ref={ref}
      className={cn(
        linkVariants({ variant }),
        (arrow || external) && "[&_svg]:size-3.5",
        className,
      )}
      target={external ? "_blank" : target}
      rel={external ? "noreferrer" : rel}
      {...props}
    >
      {linkChildren(children, arrow, external)}
    </a>
  ),
);
TextLink.displayName = "TextLink";

type AnchorProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & LinkExtras;

const RouterAnchor = React.forwardRef<HTMLAnchorElement, AnchorProps>(
  ({ variant, arrow, external, className, children, ...props }, ref) => (
    <a
      ref={ref}
      className={cn(
        linkVariants({ variant }),
        (arrow || external) && "[&_svg]:size-3.5",
        className,
      )}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      {...props}
    >
      {linkChildren(children, arrow, external)}
    </a>
  ),
);
RouterAnchor.displayName = "RouterAnchor";

/** The router's `Link` with the design system's link styles; `to` and
 *  `params` stay typed. */
const Link = createLink(RouterAnchor);

export { Link, TextLink, linkVariants };
