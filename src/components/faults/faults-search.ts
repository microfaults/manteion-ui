/**
 * The Faults list's view state in the URL: the open fault (`selected`), the
 * sort (`sort`, `dir`) and the type filter (`type`, a comma list of fault
 * categories). A reload or a shared link restores them; values the page does
 * not know are dropped.
 */
import type { DataTableSort } from "@/components/ui/data-table";
import { formatParams } from "@/lib/faults";
import { validateDetailSearch } from "@/lib/use-detail-selection";
import type { FaultCategory, FaultSpec } from "@/types/api";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";

export const FAULT_SORT_KEYS = ["name"] as const;
export type FaultSortKey = (typeof FAULT_SORT_KEYS)[number];

/** The filter chips, in their canonical order. */
export const FAULT_TYPES: readonly FaultCategory[] = ["inline", "network", "resource"];

export const FAULT_TYPE_LABELS: Record<FaultCategory, string> = {
  inline: "Inline",
  network: "Network",
  resource: "Resource",
};

/** The order with no sort in the URL. */
export const DEFAULT_FAULT_SORT: DataTableSort = { key: "name", dir: "asc" };

export interface FaultsSearch {
  selected?: string;
  sort?: FaultSortKey;
  dir?: "asc" | "desc";
  /** Comma list of known categories, canonical order. */
  type?: string;
}

const isSortKey = (v: unknown): v is FaultSortKey =>
  typeof v === "string" && (FAULT_SORT_KEYS as readonly string[]).includes(v);

/** Known categories from a `type` value, deduplicated, in canonical order. */
export function parseFaultTypes(value: unknown): FaultCategory[] {
  if (typeof value !== "string") return [];
  const asked = new Set(value.split(",").map((v) => v.trim()));
  return FAULT_TYPES.filter((t) => asked.has(t));
}

/** Route `validateSearch`: keeps `selected`, a known `sort` with its `dir`
 *  (ascending unless it says descending) and the known `type`s. */
export function validateFaultsSearch(search: Record<string, unknown>): FaultsSearch {
  const out: FaultsSearch = { ...validateDetailSearch(search) };
  if (isSortKey(search.sort)) {
    out.sort = search.sort;
    out.dir = search.dir === "desc" ? "desc" : "asc";
  }
  const types = parseFaultTypes(search.type);
  if (types.length > 0) out.type = types.join(",");
  return out;
}

export function useFaultsSearch(): {
  sort: DataTableSort;
  types: FaultCategory[];
  setSort: (sort: DataTableSort | null) => void;
  setTypes: (types: readonly FaultCategory[]) => void;
} {
  const search = validateFaultsSearch(useSearch({ strict: false }) as Record<string, unknown>);
  const navigate = useNavigate();
  const update = useCallback(
    (patch: Partial<FaultsSearch>) => {
      navigate({
        to: ".",
        // View state: replace, so Back still closes a panel.
        search: ((prev: Record<string, unknown>) => ({ ...prev, ...patch })) as never,
        replace: true,
      });
    },
    [navigate],
  );
  const setSort = useCallback(
    (sort: DataTableSort | null) =>
      update(
        sort && isSortKey(sort.key)
          ? { sort: sort.key, dir: sort.dir }
          : { sort: undefined, dir: undefined },
      ),
    [update],
  );
  const setTypes = useCallback(
    (types: readonly FaultCategory[]) => {
      const known = FAULT_TYPES.filter((t) => types.includes(t));
      update({ type: known.length ? known.join(",") : undefined });
    },
    [update],
  );
  return {
    sort: search.sort ? { key: search.sort, dir: search.dir ?? "asc" } : DEFAULT_FAULT_SORT,
    types: parseFaultTypes(search.type),
    setSort,
    setTypes,
  };
}

/** Faults whose name, fault type or parameters contain `query` (any case),
 *  of one of `types` when any is given. */
export function filterFaults(
  specs: readonly FaultSpec[],
  query: string,
  types: readonly FaultCategory[],
): FaultSpec[] {
  const q = query.trim().toLowerCase();
  return specs.filter(
    (s) =>
      (types.length === 0 || types.includes(s.category)) &&
      (!q ||
        s.name.toLowerCase().includes(q) ||
        s.fault_type.toLowerCase().includes(q) ||
        formatParams(s).toLowerCase().includes(q)),
  );
}
