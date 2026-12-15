import { CopyButton } from "@/components/ui/copy-button";
import { cn, middle } from "@/lib/utils";

export interface InlineIdProps {
  value: string;
  /** Cut in the middle past this many characters: "exp-…1c9e". */
  maxChars?: number;
  /** Adds a copy button that copies the full value. */
  copyable?: boolean;
  className?: string;
}

/** An identifier inside text or a cell: a mono chip, cut in the middle when
 *  long, with the full value read by screen readers and shown on hover. */
function InlineId({ value, maxChars, copyable = false, className }: InlineIdProps) {
  const shown = middle(value, maxChars);
  const cut = shown !== value;
  return (
    <span
      className={cn(
        "inline-flex h-5 max-w-full items-center gap-0.5 rounded-sm border border-border bg-surface-sunken px-1 align-middle font-mono text-[12px] leading-4 text-mono whitespace-nowrap",
        className,
      )}
      title={cut ? value : undefined}
    >
      <span aria-hidden={cut || undefined}>{shown}</span>
      {cut ? <span className="sr-only">{value}</span> : null}
      {copyable ? (
        <CopyButton
          value={value}
          label={cut ? "Copy id" : `Copy ${value}`}
          className="-mr-0.5 size-4 [&_svg]:size-3"
        />
      ) : null}
    </span>
  );
}

export { InlineId };
