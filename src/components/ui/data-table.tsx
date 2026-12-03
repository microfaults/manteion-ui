/**
 * DataTable: a list in a frame, with sortable headers, a sticky header band,
 * hover and selected rows, skeleton rows while loading, and an empty and a
 * no-results state. Rows open with a click, Enter or Space. A port of the
 * design system's DataTable, TableToolbar and FilterChip onto token classes.
 */
import { Check, Search } from "lucide-react";
import { type CSSProperties, type ReactNode, useState } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";
import { useElementWidth } from "@/lib/use-element-width";
import { cn, plural } from "@/lib/utils";

export interface DataTableColumn<Row> {
  key: string;
  header: ReactNode;
  mono?: boolean;
  muted?: boolean;
  /** Right-aligned tabular figures. */
  numeric?: boolean;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  /** What the column sorts by; defaults to `row[key]`. */
  sortValue?: (row: Row) => string | number;
  /** Cell content; defaults to `row[key]`. */
  render?: (row: Row) => ReactNode;
  fit?: boolean;
  /** `"middle"` cuts ids in the middle at `maxChars` (default 28). */
  truncate?: boolean | "middle";
  maxChars?: number;
  wrap?: boolean;
  width?: number | string;
  /** Width of this column's loading bar, e.g. "60%". */
  skeleton?: string;
  /** Hide the column below the nav breakpoint (900px), where a list keeps
   *  only its identifying column and its status or primary control; the
   *  hidden values stay one tap away in the row's panel or page. `"split"`
   *  (1200px) is for secondary columns of a table that shares its row. */
  hideBelow?: "nav" | "split";
}

export interface DataTableSort {
  key: string;
  dir: "asc" | "desc";
}

export interface DataTableProps<Row> {
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  getRowId?: (row: Row) => string;
  /** The current sort. With `onSortChange`, sorting is the caller's: rows
   *  render in the order given. */
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort;
  onSortChange?: (sort: DataTableSort | null) => void;
  selectedId?: string | null;
  onRowClick?: (row: Row) => void;
  loading?: boolean;
  skeletonRows?: number;
  /** Shown when there are no rows at all. */
  empty?: ReactNode;
  /** Shown instead of `empty` when filters hide every row. */
  noResults?: ReactNode;
  toolbar?: ReactNode;
  /** A last column of row actions, shown on hover or focus. */
  rowActions?: (row: Row) => ReactNode;
  /** Rows 36px (compact) or 48px (comfortable). */
  density?: "compact" | "comfortable";
  /** Scroll inside with a sticky header. */
  maxHeight?: number | string;
  /** Visually hidden table caption. */
  caption?: string;
  className?: string;
}

/** Ascending, then descending, then not at all; another column starts at
 *  ascending. */
export function nextSort(current: DataTableSort | null, key: string): DataTableSort | null {
  if (!current || current.key !== key) return { key, dir: "asc" };
  return current.dir === "asc" ? { key, dir: "desc" } : null;
}

function cellValue<Row>(row: Row, key: string): unknown {
  return (row as Record<string, unknown>)[key];
}

/** A sorted copy: numbers numerically, everything else by `localeCompare`
 *  with numeric collation ("latency 50ms" before "latency 100ms").
 *  Stable, so equal rows keep their order. */
export function sortRows<Row>(
  rows: readonly Row[],
  columns: readonly DataTableColumn<Row>[],
  sort: DataTableSort | null,
): Row[] {
  if (!sort) return [...rows];
  const col = columns.find((c) => c.key === sort.key);
  const get = col?.sortValue ?? ((r: Row) => cellValue(r, sort.key));
  const sign = sort.dir === "desc" ? -1 : 1;
  return rows
    .map((row, i) => ({ row, i, v: get(row) }))
    .sort((a, b) => {
      const r =
        typeof a.v === "number" && typeof b.v === "number"
          ? a.v - b.v
          : String(a.v ?? "").localeCompare(String(b.v ?? ""), undefined, {
              numeric: true,
              sensitivity: "base",
            });
      return r === 0 ? a.i - b.i : sign * r;
    })
    .map((x) => x.row);
}

// A click that starts on one of these inside a row belongs to that control.
const CONTROLS =
  "a, button, input, select, textarea, label, [role=switch], [role=checkbox], [role=combobox]";

const SKELETON_WIDTHS = [70, 50, 40, 60, 30];

function hideClass<Row>(c: DataTableColumn<Row>): string | undefined {
  if (c.hideBelow === "nav") return "max-nav:hidden";
  if (c.hideBelow === "split") return "max-split:hidden";
  return undefined;
}

const BODY_CELL =
  "h-[var(--density-row)] whitespace-nowrap border-b border-border px-3 py-0 align-middle";

export function DataTable<Row>({
  columns,
  rows,
  getRowId = (r) => String(cellValue(r, "id")),
  sort,
  defaultSort,
  onSortChange,
  selectedId,
  onRowClick,
  loading = false,
  skeletonRows = 6,
  empty,
  noResults,
  toolbar,
  rowActions,
  density = "compact",
  maxHeight,
  caption,
  className,
}: DataTableProps<Row>) {
  const [scrollRef, scrollWidth] = useElementWidth();
  const [innerSort, setInnerSort] = useState<DataTableSort | null>(sort ?? defaultSort ?? null);
  const current = onSortChange ? (sort ?? null) : innerSort;
  const shown = onSortChange ? rows : sortRows(rows, columns, current);
  const toggle = (key: string) => {
    const next = nextSort(current, key);
    if (onSortChange) onSortChange(next);
    else setInnerSort(next);
  };
  const colCount = columns.length + (rowActions ? 1 : 0);

  let body: ReactNode;
  if (loading) {
    body = Array.from({ length: skeletonRows }, (_, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows never reorder
      <tr key={i}>
        {columns.map((c, j) => (
          <td key={c.key} className={cn(BODY_CELL, hideClass(c))}>
            <Skeleton
              width={c.skeleton ?? `${SKELETON_WIDTHS[(i + j) % SKELETON_WIDTHS.length]}%`}
            />
          </td>
        ))}
        {rowActions ? <td className={BODY_CELL} /> : null}
      </tr>
    ));
  } else if (shown.length === 0) {
    body = (
      <tr>
        <td colSpan={colCount} className="p-0 align-middle">
          {/* The table can be wider than the frame on a phone: keep the
              message in the visible part, as wide as the scroll area. */}
          <div
            data-part="table-state"
            className="sticky left-0 max-w-full"
            style={scrollWidth ? { width: scrollWidth, maxWidth: "none" } : undefined}
          >
            {noResults ?? empty ?? <EmptyState title="Nothing here yet." compact />}
          </div>
        </td>
      </tr>
    );
  } else {
    body = shown.map((row) => {
      const id = getRowId(row);
      return (
        <TableRow
          key={id}
          data-row-id={id}
          clickable={!!onRowClick}
          selected={selectedId != null && selectedId === id}
          className="group/row border-b-0"
          onClick={
            onRowClick
              ? (e) => {
                  const control = (e.target as Element).closest?.(CONTROLS);
                  if (control && control !== e.currentTarget) return;
                  onRowClick(row);
                }
              : undefined
          }
        >
          {columns.map((c) => (
            <TableCell
              key={c.key}
              mono={c.mono}
              muted={c.muted}
              numeric={c.numeric}
              align={c.align}
              fit={c.fit}
              truncate={c.truncate}
              maxChars={c.maxChars}
              wrap={c.wrap}
              className={cn(BODY_CELL, c.wrap && "whitespace-normal py-2", hideClass(c))}
            >
              {c.render ? c.render(row) : (cellValue(row, c.key) as ReactNode)}
            </TableCell>
          ))}
          {rowActions ? (
            <TableCell fit className={BODY_CELL}>
              <span className="opacity-0 transition-opacity duration-fast ease-standard group-focus-within/row:opacity-100 group-hover/row:opacity-100 [@media(pointer:coarse)]:opacity-100">
                {rowActions(row)}
              </span>
            </TableCell>
          ) : null}
        </TableRow>
      );
    });
  }

  const style: CSSProperties | undefined = maxHeight !== undefined ? { maxHeight } : undefined;

  return (
    <div
      data-density={density}
      className={cn(
        "relative flex min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-card text-card-foreground",
        className,
      )}
    >
      {toolbar}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-auto"
        style={style}
        aria-busy={loading || undefined}
      >
        <table className="w-full border-separate border-spacing-0 text-body text-foreground">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr>
              {columns.map((c) => (
                <TableHead
                  key={c.key}
                  numeric={c.numeric}
                  align={c.align}
                  sortable={c.sortable}
                  sort={current?.key === c.key ? current.dir : null}
                  onSort={() => toggle(c.key)}
                  style={c.width !== undefined ? { width: c.width } : undefined}
                  className={cn("h-9 px-3", hideClass(c))}
                >
                  {c.header}
                </TableHead>
              ))}
              {rowActions ? (
                <TableHead className="h-9 px-3">
                  <span className="sr-only">Actions</span>
                </TableHead>
              ) : null}
            </tr>
          </thead>
          <tbody className="[&>tr:last-child>td]:border-b-0">{body}</tbody>
        </table>
      </div>
    </div>
  );
}

export interface TableToolbarProps {
  search?: string;
  onSearch?: (q: string) => void;
  searchLabel?: string;
  placeholder?: string;
  /** FilterChips or a Select. */
  filters?: ReactNode;
  /** Rows shown after filtering. */
  shown?: number;
  /** All rows; without it there is no count. */
  total?: number;
  /** A singular, or a [singular, plural] pair. */
  noun?: string | readonly [string, string];
  actions?: ReactNode;
  className?: string;
}

/** "14 rules", "6 of 14 rules", "1 rule", "No rules". */
export function toolbarCount(
  shown: number,
  total: number,
  noun: string | readonly [string, string],
): string {
  if (shown === total) return plural(total, noun);
  const many = typeof noun === "string" ? `${noun}s` : noun[1];
  return `${shown.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} ${many}`;
}

/** Search, filters and the result count above a table. The count is a
 *  polite live region, so a change is announced. */
export function TableToolbar({
  search,
  onSearch,
  searchLabel = "Search",
  placeholder = "Search",
  filters,
  shown,
  total,
  noun = "row",
  actions,
  className,
}: TableToolbarProps) {
  return (
    <div
      // biome-ignore lint/a11y/useSemanticElements: the <search> element is too new to rely on
      role="search"
      className={cn(
        "flex flex-wrap items-center gap-2 border-b border-border px-3 py-2",
        className,
      )}
    >
      {onSearch !== undefined || search !== undefined ? (
        <div className="w-60 max-w-full">
          <Input
            size="sm"
            leadingIcon={Search}
            value={search ?? ""}
            placeholder={placeholder}
            aria-label={searchLabel}
            onChange={(e) => onSearch?.(e.target.value)}
            clearable
            onClear={() => onSearch?.("")}
          />
        </div>
      ) : null}
      {filters}
      {total !== undefined ? (
        <span
          aria-live="polite"
          className="ml-auto whitespace-nowrap text-small text-muted-foreground"
        >
          {toolbarCount(shown ?? total, total, noun)}
        </span>
      ) : null}
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </div>
  );
}

export interface FilterChipProps {
  pressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  count?: number;
  children: ReactNode;
  className?: string;
}

/** A toggle filter. Unpressed chips carry the `input` edge every control
 *  has (3:1); pressed chips gain a check, a tint and a primary edge. */
export function FilterChip({
  pressed = false,
  onPressedChange,
  count,
  children,
  className,
}: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onPressedChange?.(!pressed)}
      className={cn(
        "inline-flex h-control-sm items-center gap-1.5 whitespace-nowrap rounded-full border border-input px-3 text-small font-medium text-foreground transition-colors duration-fast ease-standard hover:bg-accent",
        pressed && "border-primary bg-primary-muted pl-2",
        className,
      )}
    >
      {pressed ? <Check aria-hidden="true" className="size-3 text-primary" /> : null}
      {children}
      {count !== undefined ? (
        <span className="font-mono text-[11px] text-muted-foreground">{count}</span>
      ) : null}
    </button>
  );
}
