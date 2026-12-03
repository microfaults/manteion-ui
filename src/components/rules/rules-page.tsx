import { ListDetail } from "@/components/layout/list-detail";
import { PageHeader } from "@/components/layout/topbar";
import { RuleEditorPanel } from "@/components/rules/rule-editor-panel";
import { newRuleButton } from "@/components/rules/rules-page.styles";
import { filterRules, ruleServices, useRulesSearch } from "@/components/rules/rules-search";
import {
  TargetBadge,
  deriveTarget,
  ruleSubtitle,
  specLookup,
} from "@/components/rules/target-badge";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  type DataTableColumn,
  TableToolbar,
  sortRows,
} from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { faultsApi, rulesApi } from "@/lib/api";
import { NEW_ITEM, useDetailSelection } from "@/lib/use-detail-selection";
import type { Rule } from "@/types/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";

export function RulesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const { selected, select } = useDetailSelection();
  const { sort, service, setSort, setService } = useRulesSearch();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["rules"],
    queryFn: rulesApi.listRules,
  });
  const faultSpecs = useQuery({
    queryKey: ["fault-specs"],
    queryFn: faultsApi.listFaultSpecs,
    staleTime: 60_000,
    retry: false,
  });
  const specsById = useMemo(() => specLookup(faultSpecs.data), [faultSpecs.data]);

  const toggleEnabled = useMutation({
    mutationFn: (rule: Rule) =>
      rulesApi.updateRule(rule.id, {
        name: rule.name,
        service: rule.service,
        enabled: !rule.enabled,
        priority: rule.priority,
        mode: rule.mode,
        start_policy: rule.start_policy,
        action: rule.action,
        match: rule.match,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["rules"] }),
  });

  const columns: DataTableColumn<Rule>[] = [
    {
      key: "name",
      header: "Rule",
      sortable: true,
      wrap: true,
      render: (r) => (
        <>
          <div className="font-mono text-mono-value font-medium text-mono">{r.name}</div>
          <div className="text-small text-muted-foreground max-nav:hidden">
            {ruleSubtitle(r, specsById)}
          </div>
          {/* Narrow, the Service column is hidden: its value takes this line. */}
          <div className="font-mono text-small text-muted-foreground nav:hidden">{r.service}</div>
        </>
      ),
    },
    { key: "service", header: "Service", mono: true, hideBelow: "nav" },
    {
      key: "target",
      header: "Target",
      hideBelow: "nav",
      render: (r) => <TargetBadge target={deriveTarget(r, specsById)} />,
    },
    { key: "priority", header: "Match priority", numeric: true, mono: true, hideBelow: "nav" },
    {
      key: "enabled",
      header: "Status",
      align: "right",
      fit: true,
      render: (r) => (
        <div className="flex justify-end">
          <Switch
            checked={r.enabled}
            aria-label={`Enable ${r.name}`}
            disabled={toggleEnabled.isPending}
            onCheckedChange={() => toggleEnabled.mutate(r)}
          />
        </div>
      ),
    },
  ];

  const all = data ?? [];
  const rows = isError ? [] : sortRows(filterRules(all, search, service), columns, sort);
  const query = search.trim();
  const filtered = query !== "" || service !== null;
  const clearFilters = () => {
    setSearch("");
    setService(null);
  };
  const isNew = selected === NEW_ITEM;

  const serviceName = service ? <span className="font-mono">{service}</span> : null;
  const noResultsTitle =
    query && service ? (
      <>
        No rules match “{query}” in {serviceName}.
      </>
    ) : query ? (
      <>No rules match “{query}”.</>
    ) : (
      <>No rules in {serviceName}.</>
    );

  const list = (
    <DataTable<Rule>
      className="flex-1"
      caption="Rules"
      columns={columns}
      rows={rows}
      selectedId={selected}
      onRowClick={(r) => select(r.id)}
      loading={isLoading}
      sort={sort}
      onSortChange={setSort}
      toolbar={
        <TableToolbar
          search={search}
          onSearch={setSearch}
          searchLabel="Search rules"
          placeholder="Search rules…"
          filters={
            <Select
              size="sm"
              aria-label="Filter by service"
              className="w-auto min-w-40"
              value={service ?? ""}
              onValueChange={(v) => setService(v || null)}
              options={[
                { value: "", label: "All services" },
                ...ruleServices(all, service).map((s) => ({ value: s, label: s, mono: true })),
              ]}
            />
          }
          shown={rows.length}
          total={isLoading || isError ? undefined : all.length}
          noun={["rule", "rules"]}
        />
      }
      empty={
        isError ? (
          <EmptyState
            kind="error"
            title="Couldn't load rules"
            description="Could not reach manteion — check VITE_MANTEION_URL and that manteion-go is running."
            compact
          />
        ) : (
          <EmptyState
            title="No rules yet."
            action={
              <Button variant="outline" size="sm" onClick={() => select(NEW_ITEM)}>
                New rule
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
        title="Rules"
        actions={
          <button type="button" onClick={() => select(NEW_ITEM)} className={newRuleButton()}>
            <Plus className="size-4" />
            New rule
          </button>
        }
      />
      <ListDetail
        open={selected !== null}
        onClose={() => select(null)}
        activeId={selected}
        list={list}
        panel={
          selected !== null ? (
            <RuleEditorPanel
              ruleId={isNew ? null : selected}
              isNew={isNew}
              onSaved={(rule) => select(rule.id, { replace: true })}
              onDeleted={() => select(null, { replace: true })}
              onClose={() => select(null)}
            />
          ) : null
        }
      />
    </>
  );
}
