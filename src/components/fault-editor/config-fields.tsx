import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { FaultCatalogEntry, FaultParamSpec } from "@/types/api";
import {
  type NetworkEnvelopeState,
  type ParamScalar,
  type ParamValues,
  paramValue,
} from "./config-state";

// ─── Catalog-driven param fields ──────────────────────────────────────
// Renders one input per catalog FieldSpec. The field vocabulary comes from
// GET /api/v1/faults/catalog, so there is no per-fault-type JSX to keep in
// sync with the backend's strict params validation.

interface CatalogParamFieldsProps {
  entry: FaultCatalogEntry;
  values: ParamValues;
  onChange: (name: string, value: ParamScalar) => void;
}

export function CatalogParamFields({ entry, values, onChange }: CatalogParamFieldsProps) {
  if (entry.params.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        <code className="font-mono">{entry.fault_type}</code> takes no parameters.
      </p>
    );
  }
  const switches = entry.params.filter((p) => p.type === "bool");
  const inputs = entry.params.filter((p) => p.type !== "bool");
  return (
    <div className="space-y-3">
      {inputs.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {inputs.map((param) => (
            <ParamInput
              key={param.name}
              param={param}
              value={paramValue(param, values)}
              onChange={(v) => onChange(param.name, v)}
            />
          ))}
        </div>
      ) : null}
      {switches.map((param) => (
        <ParamSwitch
          key={param.name}
          param={param}
          value={paramValue(param, values) === true}
          onChange={(v) => onChange(param.name, v)}
        />
      ))}
    </div>
  );
}

function paramLabel(param: FaultParamSpec): string {
  return param.name.replace(/_/g, " ");
}

function ParamInput({
  param,
  value,
  onChange,
}: {
  param: FaultParamSpec;
  value: ParamScalar;
  onChange: (v: ParamScalar) => void;
}) {
  const id = `fe-param-${param.name}`;
  if (param.type === "enum") {
    return (
      <Field
        label={paramLabel(param)}
        required={param.required}
        htmlFor={id}
        help={param.description}
      >
        <Select
          id={id}
          mono
          value={String(value)}
          onValueChange={(v) => onChange(v)}
          options={param.enum ?? []}
        />
      </Field>
    );
  }
  if (param.type === "int" || param.type === "float") {
    return (
      <Field
        label={paramLabel(param)}
        required={param.required}
        htmlFor={id}
        help={param.description}
      >
        <Input
          id={id}
          type="number"
          step={param.type === "float" ? 0.05 : 1}
          value={Number(value)}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </Field>
    );
  }
  // duration | string
  return (
    <Field
      label={paramLabel(param)}
      required={param.required}
      htmlFor={id}
      help={param.description}
    >
      <Input
        id={id}
        value={String(value)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={param.type === "duration" ? "250ms" : undefined}
        mono
      />
    </Field>
  );
}

function ParamSwitch({
  param,
  value,
  onChange,
}: {
  param: FaultParamSpec;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = `fe-param-${param.name}`;
  return (
    <div className="flex items-center justify-between rounded-md border border-border px-3 py-2.5">
      <div>
        <Label htmlFor={id} className="text-sm font-medium">
          {param.name.replace(/_/g, " ")}
        </Label>
        {param.description ? (
          <p className="text-xs text-muted-foreground">{param.description}</p>
        ) : null}
      </div>
      <Switch id={id} checked={value} onCheckedChange={onChange} />
    </div>
  );
}

// ─── Network envelope ─────────────────────────────────────────────────
// Lives OUTSIDE params (FaultSpec.network): selects which traffic the toxic
// applies to. Required for the network category; target is mandatory with
// the default proxy host.

interface NetworkEnvelopeFieldsProps {
  value: NetworkEnvelopeState;
  onChange: (patch: Partial<NetworkEnvelopeState>) => void;
}

export function NetworkEnvelopeFields({ value, onChange }: NetworkEnvelopeFieldsProps) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium text-muted-foreground">Network envelope</p>
      <Field label="Target *" htmlFor="fe-net-target" help="Logical upstream service name">
        <Input
          id="fe-net-target"
          value={value.target}
          onChange={(e) => onChange({ target: e.target.value })}
          placeholder="productcatalogservice"
          mono
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Direction" htmlFor="fe-net-dir">
          <Select
            id="fe-net-dir"
            mono
            value={value.direction || "downstream"}
            onValueChange={(v) => onChange({ direction: v as "upstream" | "downstream" })}
            options={["upstream", "downstream"]}
          />
        </Field>
        <Field label="Scope (0–1)" htmlFor="fe-net-scope" help="Fraction of connections; 0 = all">
          <Input
            id="fe-net-scope"
            type="number"
            min={0}
            max={1}
            step={0.1}
            value={value.scope}
            onChange={(e) => onChange({ scope: Number(e.target.value) })}
          />
        </Field>
      </div>
    </div>
  );
}
