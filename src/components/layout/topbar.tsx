/**
 * PageHeader: the environment and the page's ancestors as breadcrumbs, then
 * the page title as its only h1, which also names the document. Below the
 * nav breakpoint a back link to the nearest linked ancestor replaces the
 * crumbs. An optional tab band sits under it.
 *
 * From the nav breakpoint up the header is one 56px row and the title
 * truncates before the meta or the actions do. Below it the header wraps and
 * the title is never cut: the title group takes the title's whole width, so
 * the meta and the actions move to a second row whenever they do not fit
 * beside it, and a title longer than the row itself wraps onto more lines.
 */
import { Button } from "@/components/ui/button";
import { ENV_NAME } from "@/lib/environment";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { usePageTitle } from "./page-title";

/** An ancestor: a plain label, or a label with the page it links to. */
export type Crumb = string | { label: string; to: string };

export interface PageHeaderProps {
  /** The page's name; object pages pass their id with `mono`. */
  title: string;
  /** Ancestors after the environment, nearest last. */
  crumbs?: Crumb[];
  mono?: boolean;
  meta?: ReactNode;
  actions?: ReactNode;
  tabs?: ReactNode;
  className?: string;
}

const label = (c: Crumb) => (typeof c === "string" ? c : c.label);

export function PageHeader({
  title,
  crumbs = [],
  mono = false,
  meta,
  actions,
  tabs,
  className,
}: PageHeaderProps) {
  usePageTitle(title);
  const trail: Crumb[] = [ENV_NAME, ...crumbs];
  const back = [...crumbs].reverse().find((c): c is { label: string; to: string } => {
    return typeof c !== "string";
  });

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-header flex h-topbar shrink-0 items-center gap-4 border-b border-border bg-background px-6",
          "max-nav:h-auto max-nav:min-h-topbar max-nav:flex-wrap max-nav:gap-x-2 max-nav:gap-y-1 max-nav:py-2 max-nav:pr-2",
          // Narrow, the back button fills the left edge; without one the
          // title keeps the list's inset.
          back ? "max-nav:pl-1" : "max-nav:pl-4",
          className,
        )}
      >
        <div
          data-part="title-group"
          className="flex min-w-0 flex-[0_1_auto] items-center gap-2 max-nav:flex-[1_1_auto]"
        >
          {back ? (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="size-control-sm max-nav:min-h-target-touch max-nav:min-w-target-touch nav:hidden"
            >
              <Link to={back.to} aria-label={`Back to ${back.label}`}>
                <ArrowLeft aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
          <nav aria-label="Breadcrumb" className="shrink-0 max-nav:hidden">
            <ol className="flex items-center gap-1.5 text-body text-muted-foreground">
              {trail.map((c) => (
                <li key={label(c)} className="contents">
                  {typeof c === "string" ? (
                    <span>{c}</span>
                  ) : (
                    <Link
                      to={c.to}
                      className="rounded-sm text-muted-foreground no-underline underline-offset-[3px] hover:text-foreground hover:underline"
                    >
                      {c.label}
                    </Link>
                  )}
                  <span aria-hidden="true">/</span>
                </li>
              ))}
            </ol>
          </nav>
          <h1
            className={cn(
              "truncate text-title text-foreground max-nav:text-heading max-nav:whitespace-normal max-nav:[overflow-wrap:anywhere]",
              mono && "font-mono text-[1.125rem] font-semibold leading-7 tracking-normal",
            )}
          >
            {title}
          </h1>
        </div>
        {meta ? (
          <div data-part="meta" className="flex shrink-0 items-center gap-2">
            {meta}
          </div>
        ) : null}
        {actions ? (
          <div data-part="actions" className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        ) : null}
      </header>
      {tabs ? (
        <div className="shrink-0 border-b border-border bg-background px-6">{tabs}</div>
      ) : null}
    </>
  );
}
