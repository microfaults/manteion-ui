import type * as React from "react";

import { CopyButton } from "@/components/ui/copy-button";
import { InlineId } from "@/components/ui/inline-id";
import { cn } from "@/lib/utils";

export interface CodeBlockProps {
  /** The code, verbatim. Copy is offered only for a string. */
  children?: React.ReactNode;
  /** Shown in the head: "JSON", "rego", "bash". Without it the copy button
   *  floats top right. */
  language?: string;
  copy?: boolean;
  /** Wrap long lines instead of scrolling. */
  wrap?: boolean;
  /** Scroll inside past this height. */
  maxHeight?: number | string;
  /** Renders an InlineId. */
  inline?: boolean;
  className?: string;
}

/** Code and commands in mono on a sunken well, with a language label and a
 *  copy button. */
function CodeBlock({
  children,
  language,
  copy = true,
  wrap = false,
  maxHeight,
  inline = false,
  className,
}: CodeBlockProps) {
  const text = typeof children === "string" ? children : undefined;

  if (inline) {
    if (text !== undefined) return <InlineId value={text} className={className} />;
    return (
      <code
        className={cn(
          "inline-flex h-5 max-w-full items-center rounded-sm border border-border bg-surface-sunken px-1 align-middle font-mono text-[12px] leading-4 text-mono whitespace-nowrap",
          className,
        )}
      >
        {children}
      </code>
    );
  }

  const copyButton = copy && text ? <CopyButton value={text} label="Copy code" /> : null;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md border border-border bg-surface-sunken",
        className,
      )}
    >
      {language ? (
        <div className="flex h-8 items-center justify-between border-b border-border pl-3 pr-1">
          <span className="font-mono text-mono-label uppercase text-muted-foreground">
            {language}
          </span>
          {copyButton}
        </div>
      ) : copyButton ? (
        <span className="absolute right-1 top-1">{copyButton}</span>
      ) : null}
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the pre is focusable so keyboard users can scroll it
        tabIndex={0}
        style={maxHeight !== undefined ? { maxHeight } : undefined}
        className={cn(
          "overflow-auto p-3 font-mono text-mono-value text-mono [tab-size:2]",
          wrap && "whitespace-pre-wrap [overflow-wrap:anywhere]",
        )}
      >
        <code>{children}</code>
      </pre>
    </div>
  );
}

export { CodeBlock };
