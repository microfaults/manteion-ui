/**
 * Every word the public demo uses to say what it runs on: the console's
 * DemoNotice bar, the landing page's card, header badge and footer. A build
 * attached to a cluster would switch DEMO_MODE to `live`.
 */
export type DemoMode = "simulated" | "live";

export interface DemoCopy {
  label: string;
  detail: string;
  link: string;
  dismiss: string;
  eyebrow: string;
  title: string;
  body: string;
  facts: ReadonlyArray<readonly [string, string]>;
}

export const DEMO_MODE: DemoMode = "simulated";

export const DEMO_COPY: Readonly<Record<DemoMode, DemoCopy>> = {
  simulated: {
    label: "Simulated data",
    detail:
      "No cluster is attached to this public site. Services, runs and numbers here are simulated; the sample run replays recorded figures.",
    link: "About this demo",
    dismiss: "Dismiss for this session",
    eyebrow: "About this demo",
    title: "A simulated console with recorded results",
    body: "No cluster is attached to this public site, so the console’s services, runs and numbers are simulated in your browser. Two things are real: the sample run replays an experiment recorded on 2026-08-25, played back fast, and the measurements on this page come from that recording.",
    facts: [
      ["Simulated", "The console’s services, runs and numbers."],
      [
        "Recorded",
        "The sample run’s figures and this page’s measurements (2026-08-25, 3 × 120 s).",
      ],
      ["Why", "No cluster is attached to the public site."],
    ],
  },
  live: {
    label: "Live lab",
    detail: "Services, runs and numbers come from the attached faults-lab cluster.",
    link: "About the lab",
    dismiss: "Dismiss for this session",
    eyebrow: "Live lab",
    title: "Connected to the faults-lab cluster",
    body: "Services, runs and numbers in the console come from the attached cluster.",
    facts: [],
  },
};

/** The sample run's own words on its Overview: the replay note and the
 *  "what you just saw" summary. Functions of the numbers, so every figure
 *  comes from the fixtures and the engine; nothing here is typed in twice.
 *  Simulated mode only (a live build has no replayed sample), and it never
 *  repeats DEMO_COPY's disclosure. */
export const SAMPLE_RUN_COPY = {
  comparisonTitle: "Browse p95",
  recordedOn: (date: string) => `Recorded on ${date}`,
  replayCaption: (phases: number, seconds: number) => `${phases} × ${seconds} s, replayed fast`,
  /** "Replay of a run recorded on 2026-08-25: 3 × 120 s of browse load at 3
   *  journeys/s, played back fast, 8 s per phase here." Then, once complete,
   *  the exact request count. */
  replayNote: (o: {
    recordedOn: string;
    phases: number;
    seconds: number;
    rate: string;
    stepSeconds: number;
    requests?: string;
  }) =>
    `Replay of a run recorded on ${o.recordedOn}: ${o.phases} × ${o.seconds} s of browse load at ${o.rate}, played back fast, ${o.stepSeconds} s per phase here.${
      o.requests ? ` Each journey makes several requests: ${o.requests} in all.` : ""
    }`,
  summaryTitle: "What you just saw",
  /** One paragraph from the three recorded p95 values and their change, in
   *  parts: plain text, and `{ service }` wherever the service is named, so
   *  the panel can set the name in mono. */
  summary: (o: {
    plain: string;
    fault: string;
    after: string;
    change: string;
    delay: string;
    service: string;
  }): ReadonlyArray<string | { service: string }> => [
    `With no fault, browse p95 was ${o.plain}. With the rule adding ${o.delay} at `,
    { service: o.service },
    `, it was ${o.fault}, a change of ${o.change}. After the rule was removed it came back to ${o.after}. The product and cart pages, which make up the p95 tail, call `,
    { service: o.service },
    " about seven times each, so p95 pays the added delay about seven times over.",
  ],
  nextSteps: "Next steps",
  measuredLink: "The same figures on the landing page",
  ruleLink: (name: string) => `The rule: ${name}`,
  faultLink: (name: string) => `Its fault: ${name}`,
  phaseLink: (name: string) => `Phase ${name}`,
  measuredHref: "/#measured",
} as const;
