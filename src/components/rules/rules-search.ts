/**
 * The Rules list's view state in the URL: the open rule (`selected`), the
 * sort (`sort`, `dir`) and the service filter (`service`). A reload or a
 * shared link restores them; values the page does not know are dropped.
 */
import type { DataTableSort } from "@/components/ui/data-table";
import { validateDetailSearch } from "@/lib/use-detail-selection";
import type { Rule } from "@/types/api";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";

export const RULE_SORT_KEYS = ["name"] as const;
export type RuleSortKey = (typeof RULE_SORT_KEYS)[number];

export interface RulesSearch {
  selected?: string;
  sort?: RuleSortKey;
  dir?: "asc" | "desc";
  service?: string;
}

/** The order with no sort in the URL. */
export const DEFAULT_RULE_SORT: DataTableSort = { key: "name", dir: "asc" };

const isSortKey = (v: unknown): v is RuleSortKey =>
  typeof v === "string" && (RULE_SORT_KEYS as readonly string[]).includes(v);

/** Route `validateSearch`: keeps `selected`, a known `sort` with its `dir`
 *  (ascending unless it says descending) and a non-empty `service`. */
export function validateRulesSearch(search: Record<string, unknown>): RulesSearch {
  const out: RulesSearch = { ...validateDetailSearch(search) };
  if (isSortKey(search.sort)) {
    out.sort = search.sort;
    out.dir = search.dir === "desc" ? "desc" : "asc";
  }
  if (typeof search.service === "string" && search.service !== "") out.service = search.service;
  return out;
}

export function useRulesSearch(): {
  sort: DataTableSort;
  service: string | null;
  setSort: (sort: DataTableSort | null) => void;
  setService: (service: string | null) => void;
} {
  // Read through the validator: the route validates too, but this hook must
  // not trust whatever router it is rendered under.
  const search = validateRulesSearch(useSearch({ strict: false }) as Record<string, unknown>);
  const navigate = useNavigate();
  const update = useCallback(
    (patch: Partial<RulesSearch>) => {
      navigate({
        to: ".",
        // View state: replace, so Back still closes a panel rather than
        // stepping through sort clicks. An undefined param is left out.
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
  const setService = useCallback(
    (service: string | null) => update({ service: service || undefined }),
    [update],
  );
  return {
    // With no sort in the URL the list reads name-ascending; clearing the
    // sort (the header's third state) comes back here.
    sort: search.sort ? { key: search.sort, dir: search.dir ?? "asc" } : DEFAULT_RULE_SORT,
    service: search.service ?? null,
    setSort,
    setService,
  };
}

/** Rules whose name or service contains `query` (any case), in `service`
 *  when one is given. */
export function filterRules(rules: readonly Rule[], query: string, service: string | null): Rule[] {
  const q = query.trim().toLowerCase();
  return rules.filter(
    (r) =>
      (!service || r.service === service) &&
      (!q || r.name.toLowerCase().includes(q) || r.service.toLowerCase().includes(q)),
  );
}

/** The services to filter by: every rule's, sorted, then the current filter
 *  when it names none of them (a shared link to a service with no rules). */
export function ruleServices(rules: readonly Rule[], current: string | null): string[] {
  const known = [...new Set(rules.map((r) => r.service))].sort((a, b) => a.localeCompare(b));
  return current && !known.includes(current) ? [...known, current] : known;
}
