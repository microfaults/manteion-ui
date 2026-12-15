import { DetailPanel, ListDetail } from "@/components/layout/list-detail";
import { PageHeader } from "@/components/layout/topbar";
import { CacheBoxBadge } from "@/components/services/service-badges";
import { ServiceDetailPanel } from "@/components/services/service-detail-panel";
import { groupRow, instanceRow, listHeader } from "@/components/services/services-page.styles";
import { StatusDot } from "@/components/status-dot";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { rulesApi, servicesApi } from "@/lib/api";
import { useDetailSelection } from "@/lib/use-detail-selection";
import type { SDKInstance } from "@/types/api";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { Fragment, type KeyboardEvent, useMemo, useState } from "react";

type Status = SDKInstance["status"];

const SKELETON_ROWS = [70, 55, 65, 50];

function dotStatus(s: Status) {
  if (s === "alive") return "healthy" as const;
  if (s === "stale") return "degraded" as const;
  if (s === "dead") return "down" as const;
  return "unknown" as const;
}

/** Activate a row from the keyboard (Enter/Space), mirroring its onClick. */
function onActivate(handler: () => void) {
  return (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handler();
    }
  };
}

export function ServicesPage() {
  const [search, setSearch] = useState("");
  const { selected: selectedId, select } = useDetailSelection();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const { data, isLoading, isError } = useQuery({
    queryKey: ["sdk-instances"],
    queryFn: servicesApi.listSDKInstances,
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
  });

  const rulesQuery = useQuery({
    queryKey: ["rules"],
    queryFn: rulesApi.listRules,
  });

  const cacheBoxServices = useMemo(() => {
    const set = new Set<string>();
    for (const r of rulesQuery.data ?? []) {
      if (r.enabled && r.action.type === "cachebox") set.add(r.service);
    }
    return set;
  }, [rulesQuery.data]);

  const grouped = useMemo(() => {
    const rows = (data ?? []).filter((i) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return i.service.toLowerCase().includes(q) || i.id.toLowerCase().includes(q);
    });
    const map = new Map<string, SDKInstance[]>();
    for (const inst of rows) {
      const list = map.get(inst.service) ?? [];
      list.push(inst);
      map.set(inst.service, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (b.registered_at ?? "").localeCompare(a.registered_at ?? ""));
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [data, search]);

  const totalInstances = data?.length ?? 0;
  const totalServices = useMemo(() => new Set((data ?? []).map((i) => i.service)).size, [data]);
  const selectedInstance = useMemo(
    () => (data ?? []).find((i) => i.id === selectedId) ?? null,
    [data, selectedId],
  );

  function toggleGroup(service: string) {
    setCollapsed((c) => ({ ...c, [service]: !c[service] }));
  }

  function closePanel() {
    select(null);
  }

  return (
    <>
      <PageHeader title="Services" />

      <ListDetail
        open={selectedId !== null}
        onClose={closePanel}
        activeId={selectedId}
        list={
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
            <div className={listHeader()}>
              {data ? (
                <span className="text-xs text-muted-foreground">
                  {totalInstances} instance{totalInstances === 1 ? "" : "s"} &nbsp;·&nbsp;{" "}
                  {totalServices} service{totalServices === 1 ? "" : "s"}
                </span>
              ) : (
                <span />
              )}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search services…"
                  className="h-7 w-44 pl-8 text-xs"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden rounded-lg border">
              <div className="h-full overflow-y-auto">
                <Table aria-busy={isLoading || undefined}>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Instance ID</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="max-nav:hidden">Version</TableHead>
                      <TableHead className="max-nav:hidden">Last poll</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading &&
                      SKELETON_ROWS.map((w, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows never reorder
                        <TableRow key={i} aria-hidden="true">
                          <TableCell>
                            <Skeleton width={`${w}%`} />
                          </TableCell>
                          <TableCell>
                            <Skeleton width="50%" />
                          </TableCell>
                          <TableCell className="max-nav:hidden">
                            <Skeleton width="40%" />
                          </TableCell>
                          <TableCell className="max-nav:hidden">
                            <Skeleton width="60%" />
                          </TableCell>
                        </TableRow>
                      ))}
                    {isError && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-muted-foreground">
                          Could not reach manteion.
                        </TableCell>
                      </TableRow>
                    )}
                    {!isLoading && !isError && grouped.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-muted-foreground">
                          {search
                            ? "No instances match your search."
                            : "No SDK instances registered."}
                        </TableCell>
                      </TableRow>
                    )}
                    {grouped.map(([service, instances]) => {
                      const isCollapsed = !!collapsed[service];
                      return (
                        <Fragment key={service}>
                          <TableRow
                            className={groupRow()}
                            onClick={() => toggleGroup(service)}
                            onKeyDown={onActivate(() => toggleGroup(service))}
                            tabIndex={0}
                            aria-expanded={!isCollapsed}
                          >
                            <TableCell colSpan={4} className="font-medium">
                              <span className="inline-flex items-center gap-1.5">
                                {isCollapsed ? (
                                  <ChevronRight className="size-3.5 text-muted-foreground" />
                                ) : (
                                  <ChevronDown className="size-3.5 text-muted-foreground" />
                                )}
                                <span>{service}</span>
                                <span className="ml-1 text-xs font-normal text-muted-foreground">
                                  {instances.length} instance{instances.length === 1 ? "" : "s"}
                                </span>
                              </span>
                            </TableCell>
                          </TableRow>
                          {!isCollapsed &&
                            instances.map((i) => (
                              <TableRow
                                key={i.id}
                                data-row-id={i.id}
                                data-selected={selectedId === i.id || undefined}
                                className={instanceRow()}
                                onClick={() => select(i.id)}
                                onKeyDown={onActivate(() => select(i.id))}
                                tabIndex={0}
                                aria-current={selectedId === i.id || undefined}
                              >
                                <TableCell className="font-mono text-xs">{i.id}</TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <StatusDot
                                      status={dotStatus(i.status)}
                                      label={i.status ?? "—"}
                                    />
                                    {cacheBoxServices.has(i.service) && i.status !== "dead" && (
                                      <CacheBoxBadge />
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="font-mono text-xs max-nav:hidden">
                                  {i.version ?? "—"}
                                </TableCell>
                                <TableCell className="font-mono text-xs text-muted-foreground max-nav:hidden">
                                  {i.last_poll_at ?? "—"}
                                </TableCell>
                              </TableRow>
                            ))}
                        </Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        }
        panel={
          selectedId === null ? null : isLoading ? (
            <DetailPanel title={selectedId} back="Services" onClose={closePanel}>
              <div aria-busy="true" className="grid gap-3 p-5">
                <Skeleton width="60%" height={14} />
                <Skeleton width="40%" />
                <Skeleton width="80%" />
                <Skeleton width="70%" />
              </div>
            </DetailPanel>
          ) : !isError && !selectedInstance ? (
            // A shared link to an instance that no longer exists (or never
            // did): say so and offer a way out, as Rules and Faults do.
            <DetailPanel title="Instance not found" back="Services" onClose={closePanel}>
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="text-xs text-muted-foreground">
                  No instance exists for id <code className="font-mono">{selectedId}</code>.
                </p>
                <Button variant="outline" size="sm" onClick={() => select(null, { replace: true })}>
                  Clear selection
                </Button>
              </div>
            </DetailPanel>
          ) : (
            <ServiceDetailPanel
              instanceId={selectedId}
              fallbackService={selectedInstance?.service}
              onClose={closePanel}
            />
          )
        }
      />
    </>
  );
}
