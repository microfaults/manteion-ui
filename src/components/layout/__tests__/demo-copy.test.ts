import { DEMO_COPY } from "@/components/layout/demo-copy";
import { describe, expect, it } from "vitest";

// The design system's DemoNotice wording, verbatim.
const SIMULATED = {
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
    ["Recorded", "The sample run’s figures and this page’s measurements (2026-08-25, 3 × 120 s)."],
    ["Why", "No cluster is attached to the public site."],
  ],
};

const LIVE = {
  label: "Live lab",
  detail: "Services, runs and numbers come from the attached faults-lab cluster.",
  link: "About the lab",
  dismiss: "Dismiss for this session",
  eyebrow: "Live lab",
  title: "Connected to the faults-lab cluster",
  body: "Services, runs and numbers in the console come from the attached cluster.",
  facts: [],
};

const sources = import.meta.glob<string>(["/src/**/*.{ts,tsx}", "!**/__tests__/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

describe("DEMO_COPY", () => {
  it("holds the design system's words", () => {
    expect(DEMO_COPY.simulated).toEqual(SIMULATED);
    expect(DEMO_COPY.live).toEqual(LIVE);
  });

  it("never calls the simulated demo live", () => {
    const words = JSON.stringify(DEMO_COPY.simulated);
    expect(words).not.toMatch(/\blive\b/i);
  });

  it("is the only module that words the demo notice", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50);
    for (const phrase of ["Simulated data", "About this demo", "No cluster is attached"]) {
      const files = Object.entries(sources)
        .filter(([, text]) => text.includes(phrase))
        .map(([file]) => file);
      expect(files, phrase).toEqual(["/src/components/layout/demo-copy.ts"]);
    }
  });
});
