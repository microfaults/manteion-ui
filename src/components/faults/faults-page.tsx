/**
 * Faults: the fault library as a DataTable in the shared list-and-detail
 * layout, the same pattern as Rules. Sorted by name, filtered by type chips
 * and a search, with the count; the open fault, the sort and the type
 * filter live in the URL.
 */
import { FaultEditor } from "@/components/fault-editor";
import {
  FAULT_TYPES,
  FAULT_TYPE_LABELS,
  filterFaults,
  useFaultsSearch,
} from "@/components/faults/faults-search";
import { ListDetail } from "@/components/layout/list-detail";
import { PageHeader } from "@/components/layout/topbar";
import { TargetBadge } from "@/components/rules/target-badge";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  type DataTableColumn,
  FilterChip,
  TableToolbar,
  sortRows,
} from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { faultsApi, rulesApi } from "@/lib/api";
import { formatParams } from "@/lib/faults";
import { NEW_ITEM, useDetailSelection } from "@/lib/use-detail-selection";
import { plural } from "@/lib/utils";
import type { FaultCategory, FaultSpec } from "@/types/api";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Fragment, useMemo, useState } from "react";

export function FaultsPage() {
  const { selected, select } = useDetailSelection();
  const { sort, types, setSort, setTypes } = useFaultsSearch();
  const [search, setSearch] = useState("");

  const specsQuery = useQuery({
    queryKey: ["fault-specs"],
    queryFn: faultsApi.listFaultSpecs,
  });
  const rulesQuery = useQuery({
    queryKey: ["rules"],
    queryFn: rulesApi.listRules,
  });

  // How many rules reference each spec.
  const usedBy = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rulesQuery.data ?? []) {
      if (r.action.type === "fault_spec" && r.action.fault_spec_id) {
        counts.set(r.action.fault_spec_id, (counts.get(r.action.fault_spec_id) ?? 0) + 1);
      }
    }
    return counts;
  }, [rulesQuery.data]);
  const countOf = (id: string) => usedBy.get(id) ?? 0;

  const columns: DataTableColumn<FaultSpec>[] = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      wrap: true,
      render: (s) => (
        <>
          <div className="font-mono text-mono-value font-medium">{s.name}</div>
          <div className="text-small text-muted-foreground">
            {plural(countOf(s.id), "rule", "uses this", "use this")}
          </div>
        </>
      ),
    },
    {
      key: "category",
      header: "Type",
      render: (s) => <TargetBadge target={s.category} />,
    },
    {
      key: "params",
      header: "Params",
      muted: true,
      truncate: true,
      hideBelow: "nav",
      render: (s) => formatParams(s),
    },
    {
      key: "used_by",
      header: "Used by",
      numeric: true,
      hideBelow: "nav",
      render: (s) => countOf(s.id),
    },
  ];

  const all = specsQuery.data ?? [];
  const isError = specsQuery.isError;
  const isLoading = specsQuery.isLoading;
  const rows = isError ? [] : sortRows(filterFaults(all, search, types), columns, sort);
  const query = search.trim();
  const filtered = query !== "" || types.length > 0;
  const clearFilters = () => {
    setSearch("");
    setTypes([]);
  };
  const toggleType = (t: FaultCategory, on: boolean) =>
    setTypes(on ? [...types, t] : types.filter((x) => x !== t));
  const countByType = (t: FaultCategory) => all.filter((s) => s.category === t).length;

  const typeNames =
    types.length > 0 ? (
      <>
        {types.map((t, i) => (
          <Fragment key={t}>
            {i > 0 ? (i === types.length - 1 ? " or " : ", ") : null}
            {FAULT_TYPE_LABELS[t]}
          </Fragment>
        ))}
      </>
    ) : null;
  const noResultsTitle =
    query && typeNames ? (
      <>
        No faults match “{query}” in {typeNames}.
      </>
    ) : query ? (
      <>No faults match “{query}”.</>
    ) : (
      <>No {typeNames} faults.</>
    );

  const list = (
    <DataTable<FaultSpec>
      className="flex-1"
      caption="Faults"
      columns={columns}
      rows={rows}
      selectedId={selected}
      onRowClick={(s) => select(s.id)}
      loading={isLoading}
      sort={sort}
      onSortChange={setSort}
      toolbar={
        <TableToolbar
          search={search}
          onSearch={setSearch}
          searchLabel="Search faults"
          placeholder="Search faults…"
          filters={
            <fieldset className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
              <legend className="sr-only">Filter by type</legend>
              {FAULT_TYPES.map((t) => (
                <FilterChip
                  key={t}
                  pressed={types.includes(t)}
                  onPressedChange={(on) => toggleType(t, on)}
                  count={isLoading || isError ? undefined : countByType(t)}
                >
                  {FAULT_TYPE_LABELS[t]}
                </FilterChip>
              ))}
            </fieldset>
          }
          shown={rows.length}
          total={isLoading || isError ? undefined : all.length}
          noun={["fault", "faults"]}
        />
      }
      empty={
        isError ? (
          <EmptyState
            kind="error"
            title="Couldn't load faults"
            description="Could not reach manteion — check VITE_MANTEION_URL and that manteion-go is running."
            compact
          />
        ) : (
          <EmptyState
            title="No faults yet."
            action={
              <Button variant="outline" size="sm" onClick={() => select(NEW_ITEM)}>
                New fault
              </Button>
            }
            compact
          />
        )
      }
      noResults={
        filtered && !isError ? (
          <EmptyState
            kind="no-results"
            title={noResultsTitle}
            action={
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            }
            compact
          />
        ) : undefined
      }
    />
  );

  return (
    <>
      <PageHeader
        title="Faults"
        actions={
          <Button size="sm" onClick={() => select(NEW_ITEM)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            New fault
          </Button>
        }
      />
      <ListDetail
        open={selected !== null}
        onClose={() => select(null)}
        activeId={selected}
        list={list}
        panel={
          selected !== null ? (
            <FaultEditor
              key={selected}
              faultId={selected}
              // Stay in "new" mode after creating so several faults can be
              // made in a row; the editor resets its own fields.
              onSaved={() => {}}
              onDeleted={() => select(null, { replace: true })}
              onClose={() => select(null)}
            />
          ) : null
        }
      />
    </>
  );
}
