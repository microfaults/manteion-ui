import { ListDetail } from "@/components/layout/list-detail";
import { PageHeader } from "@/components/layout/topbar";
import { RuleEditorPanel } from "@/components/rules/rule-editor-panel";
import { listHeader, newRuleButton, ruleRow } from "@/components/rules/rules-page.styles";
import {
  TargetBadge,
  deriveTarget,
  ruleSubtitle,
  specLookup,
} from "@/components/rules/target-badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { faultsApi, rulesApi } from "@/lib/api";
import { NEW_ITEM, useDetailSelection } from "@/lib/use-detail-selection";
import type { Rule } from "@/types/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";

export function RulesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const { selected, select } = useDetailSelection();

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

  const filtered = (data ?? []).filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.service.toLowerCase().includes(search.toLowerCase()),
  );

  const totalEnabled = (data ?? []).filter((r) => r.enabled).length;
  const isNew = selected === NEW_ITEM;

  const list = (
    <Card className="flex min-h-0 flex-1 flex-col overflow-hidden p-0">
      <div className={listHeader()}>
        <div>
          <span className="text-sm font-semibold">Rules</span>
          {data && (
            <span className="ml-2 text-xs text-muted-foreground">
              {data.length} total · {totalEnabled} enabled
            </span>
          )}
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rules…"
            className="h-7 w-44 pl-8 text-xs"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Rule</TableHead>
              <TableHead>Service</TableHead>
              <TableHead>Target</TableHead>
              <TableHead className="text-right">Match priority</TableHead>
              <TableHead className="pr-5 text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">
                  Loading…
                </TableCell>
              </TableRow>
            )}
            {isError && (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">
                  Could not reach manteion.
                </TableCell>
              </TableRow>
            )}
            {!isLoading && !isError && filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">
                  {search
                    ? "No rules match your search."
                    : "No rules yet. Click New rule to create one."}
                </TableCell>
              </TableRow>
            )}
            {filtered.map((r) => (
              <TableRow
                key={r.id}
                tabIndex={0}
                data-row-id={r.id}
                data-selected={selected === r.id || undefined}
                className={ruleRow()}
                onClick={() => select(r.id)}
                onKeyDown={(e) => {
                  // Keys on the row's switch stay with the switch.
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    // Space would scroll the list; Enter's keypress would
                    // press whatever the panel focuses.
                    e.preventDefault();
                    select(r.id);
                  }
                }}
              >
                <TableCell className="pl-5">
                  <div className="font-mono text-xs font-medium">{r.name}</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    {ruleSubtitle(r, specsById)}
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs">{r.service}</TableCell>
                <TableCell>
                  <TargetBadge target={deriveTarget(r, specsById)} />
                </TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  {r.priority}
                </TableCell>
                <TableCell className="pr-5" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-end">
                    <Switch
                      checked={r.enabled}
                      aria-label={`Enable ${r.name}`}
                      disabled={toggleEnabled.isPending}
                      onCheckedChange={() => toggleEnabled.mutate(r)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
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
