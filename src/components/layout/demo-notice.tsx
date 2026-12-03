/**
 * Says what the public site runs on: one calm line at the top of the console
 * (the bar) and a card on the landing page. Every word comes from DEMO_COPY.
 * The bar has no dismiss control: the disclosure stays on every console page.
 */
import { Link } from "@/components/ui/link";
import { cn } from "@/lib/utils";
import { Info } from "lucide-react";
import { Fragment, useId } from "react";
import { DEMO_COPY, DEMO_MODE, type DemoMode } from "./demo-copy";

/** The landing card's id, and the hash the notice's link goes to. */
export const ABOUT_ANCHOR = "about";

interface DemoNoticeProps {
  mode?: DemoMode;
  variant?: "bar" | "card";
  /** Bar without the detail sentence (also automatic below 640px). */
  compact?: boolean;
  className?: string;
}

export function DemoNotice({
  mode = DEMO_MODE,
  variant = "bar",
  compact = false,
  className,
}: DemoNoticeProps) {
  const copy = DEMO_COPY[mode];
  const titleId = useId();

  if (variant === "card") {
    return (
      <aside
        id={ABOUT_ANCHOR}
        aria-labelledby={titleId}
        className={cn(
          "grid max-w-[560px] scroll-mt-4 gap-3 rounded-lg border border-border bg-card p-5",
          className,
        )}
      >
        <div className="flex items-center gap-2 font-mono text-mono-label uppercase text-muted-foreground">
          <Info aria-hidden="true" className="size-3.5 shrink-0" />
          {copy.eyebrow}
        </div>
        <h2 id={titleId} className="text-heading text-foreground">
          {copy.title}
        </h2>
        <p className="text-body text-muted-foreground">{copy.body}</p>
        {copy.facts.length > 0 ? (
          <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-small">
            {copy.facts.map(([term, text]) => (
              <Fragment key={term}>
                <dt className="font-medium text-foreground">{term}</dt>
                <dd className="text-muted-foreground">{text}</dd>
              </Fragment>
            ))}
          </dl>
        ) : null}
      </aside>
    );
  }

  return (
    <aside
      aria-label={copy.label}
      className={cn(
        "flex min-h-8 shrink-0 items-center gap-2 border-b border-border bg-card py-1 pl-4 pr-3 text-small text-muted-foreground",
        className,
      )}
    >
      <Info aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="whitespace-nowrap font-medium text-foreground">{copy.label}</span>
      {compact ? null : (
        <>
          <span aria-hidden="true" className="max-sm:hidden">
            ·
          </span>
          <span className="min-w-0 truncate max-sm:hidden">{copy.detail}</span>
        </>
      )}
      <Link to="/" hash={ABOUT_ANCHOR} className="ml-auto shrink-0 whitespace-nowrap">
        {copy.link}
      </Link>
    </aside>
  );
}
