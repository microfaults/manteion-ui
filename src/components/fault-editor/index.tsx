import { ConfirmDialog } from "@/components/confirm-dialog";
import { DetailPanel } from "@/components/layout/list-detail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { faultsApi, rulesApi } from "@/lib/api";
import { describeApiError } from "@/lib/api-errors";
import type { FaultSpecInput } from "@/lib/api/faults";
import { plural } from "@/lib/utils";
import type { FaultCategory, FaultSpec, Rule } from "@/types/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CatalogParamFields, NetworkEnvelopeFields } from "./config-fields";
import {
  type NetworkEnvelopeState,
  type ParamValues,
  buildNetworkEnvelope,
  buildParams,
  defaultNetworkEnvelope,
  entriesForCategory,
  findEntry,
  missingRequiredParams,
  networkFromSpec,
  paramValuesFromSpec,
} from "./config-state";

// ─── Props ─────────────────────────────────────────────────────────────

interface FaultEditorProps {
  faultId: string | null;
  onSaved: (spec: FaultSpec) => void;
  /** Also clears a selection that names no spec. */
  onDeleted: () => void;
  onClose: () => void;
}

const CATEGORIES: FaultCategory[] = ["inline", "network", "resource"];

// ─── Component ─────────────────────────────────────────────────────────

export function FaultEditor({ faultId, onSaved, onDeleted, onClose }: FaultEditorProps) {
  const isNew = faultId === "new";
  const qc = useQueryClient();

  // Form vocabulary + per-type param specs come from the fault catalog —
  // static per backend build, so cache aggressively.
  const catalogQuery = useQuery({
    queryKey: ["fault-catalog"],
    queryFn: faultsApi.getFaultCatalog,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const specQuery = useQuery({
    queryKey: ["fault-spec", faultId],
    queryFn: () => faultsApi.getFaultSpec(faultId ?? ""),
    enabled: !isNew && faultId !== null,
  });

  const rulesQuery = useQuery({
    queryKey: ["rules"],
    queryFn: rulesApi.listRules,
  });

  // ── Form state ──────────────────────────────────────────────────────
  const [name, setName] = useState("");
  const [category, setCategory] = useState<FaultCategory>("inline");
  const [faultType, setFaultType] = useState("latency");
  // Sparse overrides on top of the catalog defaults; see config-state.ts.
  const [params, setParams] = useState<ParamValues>({});
  const [network, setNetwork] = useState<NetworkEnvelopeState>(defaultNetworkEnvelope());
  const [description, setDescription] = useState("");
  const [rampUpS, setRampUpS] = useState(5);
  const [rampDownS, setRampDownS] = useState(5);

  useEffect(() => {
    if (isNew) return;
    const s = specQuery.data;
    if (!s) return;
    setName(s.name);
    setCategory(s.category);
    setFaultType(s.fault_type);
    setParams(paramValuesFromSpec(s));
    setNetwork(networkFromSpec(s));
    setDescription(s.description ?? "");
    setRampUpS(s.ramp_up_ms ? s.ramp_up_ms / 1000 : 0);
    setRampDownS(s.ramp_down_ms ? s.ramp_down_ms / 1000 : 0);
  }, [isNew, specQuery.data]);

  const catalog = catalogQuery.data;
  const subtypeOptions = entriesForCategory(catalog, category);
  const entry = findEntry(catalog, category, faultType);

  function handleCategoryChange(cat: FaultCategory) {
    setCategory(cat);
    const first = entriesForCategory(catalog, cat)[0];
    setFaultType(first ? first.fault_type : "");
    setParams({});
    setNetwork(defaultNetworkEnvelope());
  }

  function handleTypeChange(type: string) {
    setFaultType(type);
    setParams({});
  }

  // ── Mutations ───────────────────────────────────────────────────────
  const save = useMutation({
    mutationFn: () => {
      const input: FaultSpecInput = {
        name,
        category,
        fault_type: faultType,
        params: entry ? buildParams(entry, params) : {},
        network: category === "network" ? buildNetworkEnvelope(network) : undefined,
        description: description || undefined,
        ramp_up_ms: rampUpS > 0 ? Math.round(rampUpS * 1000) : undefined,
        ramp_down_ms: rampDownS > 0 ? Math.round(rampDownS * 1000) : undefined,
      };
      return isNew || faultId === null
        ? faultsApi.createFaultSpec(input)
        : faultsApi.updateFaultSpec(faultId, input);
    },
    onSuccess: (spec) => {
      qc.invalidateQueries({ queryKey: ["fault-specs"] });
      qc.invalidateQueries({ queryKey: ["fault-spec", spec.id] });
      onSaved(spec);
      if (isNew) {
        setName("");
        setCategory("inline");
        setFaultType("latency");
        setParams({});
        setNetwork(defaultNetworkEnvelope());
        setDescription("");
        setRampUpS(5);
        setRampDownS(5);
      }
    },
  });

  const [confirmDelete, setConfirmDelete] = useState(false);
  const del = useMutation({
    mutationFn: () => faultsApi.deleteFaultSpec(faultId ?? ""),
    onSuccess: () => {
      setConfirmDelete(false);
      qc.invalidateQueries({ queryKey: ["fault-specs"] });
      onDeleted();
    },
  });

  // ── Derived ─────────────────────────────────────────────────────────
  const usedByRules: Rule[] = (rulesQuery.data ?? []).filter(
    (r) =>
      !isNew && faultId && r.action.type === "fault_spec" && r.action.fault_spec_id === faultId,
  );

  const categoryLabel =
    category === "inline" ? "Inline" : category === "network" ? "Network" : "Resource";

  const missingRequired = entry ? missingRequiredParams(entry, params) : [];
  const missingTarget = category === "network" && network.target.trim() === "";
  const saveDisabled =
    save.isPending || name.trim() === "" || !entry || missingRequired.length > 0 || missingTarget;

  // ── Render ───────────────────────────────────────────────────────────

  if (!isNew && faultId && specQuery.isError) {
    return (
      <DetailPanel title={faultId} back="Faults" onClose={onClose}>
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-sm font-semibold">Fault not found</p>
          <p className="text-xs text-muted-foreground">
            No spec exists for id <code className="font-mono">{faultId}</code>.
          </p>
          <Button variant="outline" size="sm" onClick={onDeleted}>
            Clear selection
          </Button>
        </div>
      </DetailPanel>
    );
  }

  const footer = (
    <div className="flex w-full flex-col gap-2">
      {save.isError && (
        <p className="text-xs text-destructive">
          {save.error instanceof Error
            ? save.error.message
            : "Save failed. Check the fields above."}
        </p>
      )}
      {!save.isError && (missingRequired.length > 0 || missingTarget) ? (
        <p className="text-xs text-muted-foreground">
          Required: {[...(missingTarget ? ["network target"] : []), ...missingRequired].join(", ")}
        </p>
      ) : null}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          className="text-destructive hover:bg-destructive-muted hover:text-destructive"
          disabled={isNew || del.isPending}
          onClick={() => {
            del.reset();
            setConfirmDelete(true);
          }}
        >
          Delete
        </Button>
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="Delete this fault spec?"
          description={`Removes ${specQuery.data?.name || faultId}. This cannot be undone.`}
          confirmLabel="Delete fault spec"
          destructive
          pending={del.isPending}
          error={del.isError ? describeApiError(del.error) : undefined}
          onConfirm={() => del.mutate()}
        />
        <Button
          onClick={() => save.mutate()}
          disabled={saveDisabled}
          variant={save.isError ? "destructive" : "default"}
        >
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );

  return (
    <DetailPanel
      title={isNew ? "New fault" : specQuery.data?.name || faultId}
      subtitle={isNew ? undefined : (faultId ?? undefined)}
      back="Faults"
      onClose={onClose}
      actions={
        isNew ? undefined : (
          <Badge variant="outline" className="shrink-0 text-xs font-normal">
            {category}
          </Badge>
        )
      }
      footer={footer}
    >
      <p className="text-small text-muted-foreground">
        {isNew
          ? "Inline fault · unreferenced"
          : `${categoryLabel} fault · ${plural(usedByRules.length, "rule", "uses this", "use this")}`}
      </p>

      <div className="mt-5 flex flex-col gap-5">
        {/* Name */}
        <Field label="Name" htmlFor="fe-name">
          <Input
            id="fe-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="latency-250-jitter"
            mono
          />
        </Field>

        {/* Type selector */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Type</Label>
          <Tabs value={category} onValueChange={(v) => handleCategoryChange(v as FaultCategory)}>
            <TabsList className="grid w-full grid-cols-3">
              {CATEGORIES.map((cat) => (
                <TabsTrigger key={cat} value={cat} className="w-full min-w-0 px-1.5">
                  <span className="truncate">{cat.charAt(0).toUpperCase() + cat.slice(1)}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Fault type — a Select built from the fault catalog */}
        {catalogQuery.isLoading || catalogQuery.isError ? (
          <div className="space-y-1.5">
            <Label className="text-label">{categoryLabel} fault</Label>
            {catalogQuery.isLoading ? (
              // The Select's shape while the catalog loads.
              <div data-testid="fault-type-skeleton" aria-busy="true">
                <Skeleton height={36} className="rounded-md" />
              </div>
            ) : (
              <p className="text-xs text-destructive">
                Could not load the fault catalog (
                <code className="font-mono">GET /api/v1/faults/catalog</code>).
              </p>
            )}
          </div>
        ) : (
          <Field label={`${categoryLabel} fault`} help={entry?.description}>
            <Select
              mono
              value={faultType}
              onValueChange={handleTypeChange}
              options={subtypeOptions.map((o) => ({
                value: o.fault_type,
                label: o.fault_type,
                description: o.description,
                mono: true,
              }))}
            />
          </Field>
        )}

        {/* Network envelope (network category only) */}
        {entry?.network_required ? (
          <>
            <NetworkEnvelopeFields
              value={network}
              onChange={(patch) => setNetwork((prev) => ({ ...prev, ...patch }))}
            />
            <Separator />
          </>
        ) : null}

        {/* Params — rendered from the catalog field specs */}
        {entry ? (
          <CatalogParamFields
            entry={entry}
            values={params}
            onChange={(paramName, value) => setParams((prev) => ({ ...prev, [paramName]: value }))}
          />
        ) : null}

        {/* Timing */}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ramp up (s)" htmlFor="fe-ramp-up">
            <Input
              id="fe-ramp-up"
              type="number"
              min={0}
              value={rampUpS}
              onChange={(e) => setRampUpS(Number(e.target.value))}
            />
          </Field>
          <Field label="Ramp down (s)" htmlFor="fe-ramp-down">
            <Input
              id="fe-ramp-down"
              type="number"
              min={0}
              value={rampDownS}
              onChange={(e) => setRampDownS(Number(e.target.value))}
            />
          </Field>
        </div>

        {/* Description */}
        <Field label="Description" htmlFor="fe-desc">
          <Textarea
            id="fe-desc"
            mono={false}
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Human-readable notes about this fault primitive…"
          />
        </Field>

        {/* Used by rules */}
        {!isNew && (
          <div className="space-y-2">
            <Label className="text-xs font-medium">Used by rules</Label>
            {usedByRules.length === 0 ? (
              <p className="text-xs text-muted-foreground">No rules reference this fault.</p>
            ) : (
              <div className="overflow-hidden rounded-md border border-border">
                {usedByRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex items-center justify-between bg-muted/40 px-3 py-1.5 text-sm [&+&]:border-t [&+&]:border-border"
                  >
                    <span className="font-mono text-xs">{rule.name}</span>
                    <span className="text-xs text-muted-foreground">{rule.service}</span>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Editing this primitive updates every rule referencing it on next SDK poll.
            </p>
          </div>
        )}
      </div>
    </DetailPanel>
  );
}
