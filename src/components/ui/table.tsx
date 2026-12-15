import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import * as React from "react";

import { cn, middle } from "@/lib/utils";

const alignClass = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

type Align = keyof typeof alignClass;

export type SortDirection = "asc" | "desc";

const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <div className="relative w-full overflow-auto">
      <table ref={ref} className={cn("w-full caption-bottom text-sm", className)} {...props} />
    </div>
  ),
);
Table.displayName = "Table";

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead ref={ref} className={cn("[&_tr]:border-b", className)} {...props} />
));
TableHeader.displayName = "TableHeader";

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody ref={ref} className={cn("[&_tr:last-child]:border-0", className)} {...props} />
));
TableBody.displayName = "TableBody";

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn("border-t bg-muted/50 font-medium [&>tr]:last:border-b-0", className)}
    {...props}
  />
));
TableFooter.displayName = "TableFooter";

export interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  /** The open row of a list and detail: `aria-selected`, a primary-muted
   *  fill and a 2px primary bar on the first cell. */
  selected?: boolean;
  /** A row that opens something: a tab stop with hover on `accent`; Enter or
   *  Space on the row itself calls `onClick`. It keeps the `row` role. */
  clickable?: boolean;
}

const TableRow = React.forwardRef<HTMLTableRowElement, TableRowProps>(
  ({ className, selected, clickable, tabIndex, onClick, onKeyDown, ...props }, ref) => (
    <tr
      ref={ref}
      data-state={selected ? "selected" : undefined}
      aria-selected={selected ? true : undefined}
      tabIndex={clickable ? (tabIndex ?? 0) : tabIndex}
      onClick={onClick}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!clickable || !onClick || e.defaultPrevented) return;
        // Keys on a control inside the row stay with that control.
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          // Space would scroll the list.
          e.preventDefault();
          onClick(e as unknown as React.MouseEvent<HTMLTableRowElement>);
        }
      }}
      className={cn(
        "border-b transition-colors duration-fast ease-standard hover:bg-accent",
        "data-[state=selected]:bg-primary-muted [&[data-state=selected]>td]:bg-primary-muted [&[data-state=selected]>td:first-child]:[box-shadow:inset_2px_0_0_var(--primary)]",
        clickable && "focus-inset cursor-pointer",
        className,
      )}
      {...props}
    />
  ),
);
TableRow.displayName = "TableRow";

export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  align?: Align;
  /** Right-aligned, for numbers. */
  numeric?: boolean;
  /** The header is a button that cycles the sort. */
  sortable?: boolean;
  /** This column's sort, if it is the sorted one. */
  sort?: SortDirection | null;
  onSort?: () => void;
}

const SORT_ARIA = { asc: "ascending", desc: "descending" } as const;

const TableHead = React.forwardRef<HTMLTableCellElement, TableHeadProps>(
  ({ className, align, numeric, sortable, sort, onSort, children, ...props }, ref) => {
    const ariaSort = sortable ? (sort ? SORT_ARIA[sort] : "none") : undefined;
    const Glyph = sort === "asc" ? ArrowUp : sort === "desc" ? ArrowDown : ArrowUpDown;
    return (
      <th
        ref={ref}
        scope="col"
        aria-sort={ariaSort}
        className={cn(
          "sticky top-0 z-sticky h-10 whitespace-nowrap border-b border-border-strong bg-surface-sunken px-2 align-middle font-mono text-mono-label uppercase text-muted-foreground [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
          alignClass[align ?? (numeric ? "right" : "left")],
          sort && "text-foreground",
          className,
        )}
        {...props}
      >
        {sortable ? (
          <button
            type="button"
            onClick={onSort}
            className="-mx-1 inline-flex h-6 items-center gap-1 rounded-sm px-1 uppercase transition-colors duration-fast ease-standard hover:bg-accent hover:text-foreground"
          >
            {children}
            <Glyph aria-hidden="true" className="size-3 shrink-0" />
          </button>
        ) : (
          children
        )}
      </th>
    );
  },
);
TableHead.displayName = "TableHead";

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  align?: Align;
  /** JetBrains Mono — for ids, latencies, versions. */
  mono?: boolean;
  /** Muted-foreground text — for timestamps and secondary cells. */
  muted?: boolean;
  /** Right-aligned tabular figures. */
  numeric?: boolean;
  /** As narrow as its content. */
  fit?: boolean;
  /** `true` ends free text with an ellipsis; `"middle"` keeps the head and
   *  tail of an id. Service names are never cut. */
  truncate?: boolean | "middle";
  /** Where `truncate="middle"` cuts; default 28. */
  maxChars?: number;
  /** Let the cell break onto more lines. */
  wrap?: boolean;
}

const TableCell = React.forwardRef<HTMLTableCellElement, TableCellProps>(
  (
    {
      className,
      align,
      mono,
      muted,
      numeric,
      fit,
      truncate,
      maxChars = 28,
      wrap,
      children,
      title,
      ...props
    },
    ref,
  ) => {
    const text =
      typeof children === "string" || typeof children === "number" ? String(children) : null;
    let content: React.ReactNode = children;
    let cellTitle = title;
    if (truncate === "middle" && text !== null) {
      const shown = middle(text, maxChars);
      if (shown !== text) {
        cellTitle = text;
        content = (
          <>
            <span aria-hidden="true">{shown}</span>
            <span className="sr-only">{text}</span>
          </>
        );
      }
    } else if (truncate && text !== null) {
      cellTitle = text;
    }
    return (
      <td
        ref={ref}
        title={cellTitle}
        className={cn(
          "h-12 px-2 py-2 align-middle [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
          alignClass[align ?? (numeric ? "right" : "left")],
          mono && "font-mono text-mono-value text-mono tabular-nums",
          numeric && "tabular-nums",
          muted && "text-muted-foreground",
          fit && "w-px whitespace-nowrap",
          truncate === true && "max-w-0 overflow-hidden text-ellipsis whitespace-nowrap",
          wrap && "whitespace-normal",
          className,
        )}
        {...props}
      >
        {content}
      </td>
    );
  },
);
TableCell.displayName = "TableCell";

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption ref={ref} className={cn("mt-4 text-sm text-muted-foreground", className)} {...props} />
));
TableCaption.displayName = "TableCaption";

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
