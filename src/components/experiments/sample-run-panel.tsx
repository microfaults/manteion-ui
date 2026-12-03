/**
 * Mock build only, the sample experiment only: what a visitor needs to read
 * the run they just started. Browse p95 per phase side by side (the landing
 * page's figures), a plain note that the recorded 3 × 120 s run is replayed
 * fast, and, once it has completed with every phase replayed from the
 * recording, a short "what you just saw" with next steps.
 *
 * Every number comes from the phases' stored results (the engine stores
 * SAMPLE_RECORDED_RESULTS when it replays), the fixtures, the engine's step
 * or the rollup; none is typed in here. A modified sample, or one stopped
 * early, shows its generated numbers labelled simulated and no summary.
 */
import { type ComparedPhase, PhaseComparison } from "@/components/charts/phase-comparison";
import { phasesProvenance } from "@/components/experiments/phase-row-results";
import { SAMPLE_RUN_COPY } from "@/components/layout/demo-copy";
import { Card } from "@/components/ui/card";
import { Link, TextLink } from "@/components/ui/link";
import { faultsApi } from "@/lib/api";
import { MOCK_PHASE_STEP_MS } from "@/lib/api/mock-experiments";
import { SAMPLE_RECORDED_ON } from "@/lib/api/mock-fixtures";
import { workflowRateLabel } from "@/lib/phase-metrics";
import { usePhasesMetrics } from "@/lib/use-phase-metrics";
import { formatInteger } from "@/lib/utils";
import type { Experiment, Rule } from "@/types/api";
import { useQuery } from "@tanstack/react-query";

/** One decimal, as recorded: 10.5, 364.9, 8.4. */
const ms = (v: number) => `${v.toFixed(1)} ms`;
const signedMs = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} ms`;

/** "50ms" (a fault spec's configured delay) → "50 ms"; anything else verbatim. */
function readableDelay(raw: unknown): string | undefined {
  if (typeof raw !== "string" && typeof raw !== "number") return undefined;
  const m = /^(\d+(?:\.\d+)?)\s*ms$/.exec(String(raw));
  return m ? `${m[1]} ms` : String(raw);
}

export function SampleRunPanel({
  experiment,
  rules,
  totalRequests,
}: {
  experiment: Experiment;
  rules: readonly Rule[];
  /** The rollup's request count, shown once the run is complete. */
  totalRequests?: number;
}) {
  const phases = [...experiment.phases].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const metrics = usePhasesMetrics(experiment.id, phases);
  const complete = experiment.status === "completed";
  // Provenance of what is on the chart now: the completed phases. While the
  // run is in flight, phases already replayed from the recording are not
  // simulated, so the badge shows only once a generated number is drawn.
  const done = phases.filter((p) => p.status === "completed");
  const simulated = done.length > 0 && phasesProvenance(done.map((p) => p.id)) !== "recorded";
  // The date, the caption and the summary speak for the whole run, so they
  // wait until every phase has completed from the recording.
  const recorded =
    phases.length > 0 &&
    done.length === phases.length &&
    phasesProvenance(phases.map((p) => p.id)) === "recorded";

  const faultPhase = phases.find((p) => p.rule_ids.length > 0);
  const rule = rules.find((r) => r.id === faultPhase?.rule_ids[0]);
  const specId = rule?.action.type === "fault_spec" ? rule.action.fault_spec_id : undefined;
  const spec = useQuery({
    queryKey: ["fault-spec", specId],
    queryFn: () => faultsApi.getFaultSpec(specId ?? ""),
    enabled: !!specId,
    staleTime: 60_000,
    retry: false,
  });

  const compared: ComparedPhase[] = phases.map((p) => {
    const us = metrics.get(p.id)?.metrics?.p95_us;
    return {
      label: p.name,
      value: us != null ? us / 1000 : undefined,
      kind: p.rule_ids.length ? "fault" : "plain",
    };
  });

  const workflow = phases[0]?.workflows[0];
  const seconds = workflow?.duration_sec;
  const note =
    seconds != null && workflow
      ? SAMPLE_RUN_COPY.replayNote({
          recordedOn: SAMPLE_RECORDED_ON,
          phases: phases.length,
          seconds,
          rate: workflowRateLabel(workflow) || "its planned rate",
          stepSeconds: MOCK_PHASE_STEP_MS / 1000,
          requests:
            complete && recorded && totalRequests != null
              ? formatInteger(totalRequests)
              : undefined,
        })
      : undefined;

  const comparison = (
    <PhaseComparison
      title={SAMPLE_RUN_COPY.comparisonTitle}
      subtitle={recorded ? SAMPLE_RUN_COPY.recordedOn(SAMPLE_RECORDED_ON) : undefined}
      caption={
        recorded && seconds != null
          ? SAMPLE_RUN_COPY.replayCaption(phases.length, seconds)
          : undefined
      }
      simulated={simulated}
      phases={compared}
      height={220}
    />
  );

  const [plain, fault, after] = compared.map((c) => c.value);
  const summary =
    complete && recorded && plain != null && fault != null && after != null && rule
      ? SAMPLE_RUN_COPY.summary({
          plain: ms(plain),
          fault: ms(fault),
          after: ms(after),
          change: signedMs(fault - plain),
          delay:
            readableDelay((spec.data?.params as Record<string, unknown> | undefined)?.delay) ??
            "a fixed delay",
          service: rule.service,
        })
      : undefined;

  return (
    <div className="grid gap-4" data-testid="sample-run-panel">
      {comparison}
      {note ? <p className="max-w-[760px] text-sm text-muted-foreground">{note}</p> : null}
      {summary ? (
        <Card className="grid gap-3 p-4">
          <h2 className="text-heading">{SAMPLE_RUN_COPY.summaryTitle}</h2>
          <p className="max-w-[760px] text-sm">
            {summary.map((part, i) =>
              typeof part === "string" ? (
                part
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed sentence order
                <span key={i} className="font-mono text-mono">
                  {part.service}
                </span>
              ),
            )}
          </p>
          <div>
            <h3 className="text-label text-muted-foreground">{SAMPLE_RUN_COPY.nextSteps}</h3>
            <ul className="mt-2 grid gap-1.5">
              <li>
                <TextLink variant="standalone" arrow href={SAMPLE_RUN_COPY.measuredHref}>
                  {SAMPLE_RUN_COPY.measuredLink}
                </TextLink>
              </li>
              {rule ? (
                <li>
                  <Link variant="standalone" arrow to="/rules" search={{ selected: rule.id }}>
                    {SAMPLE_RUN_COPY.ruleLink(rule.name)}
                  </Link>
                </li>
              ) : null}
              {specId ? (
                <li>
                  <Link variant="standalone" arrow to="/faults" search={{ selected: specId }}>
                    {SAMPLE_RUN_COPY.faultLink(spec.data?.name ?? specId)}
                  </Link>
                </li>
              ) : null}
              {phases.map((p) => (
                <li key={p.id}>
                  <Link variant="standalone" arrow to="/phases/$phaseId" params={{ phaseId: p.id }}>
                    {SAMPLE_RUN_COPY.phaseLink(p.name)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
