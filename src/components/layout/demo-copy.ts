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
