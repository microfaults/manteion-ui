import { DEMO_COPY, SAMPLE_RUN_COPY } from "@/components/layout/demo-copy";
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

describe("SAMPLE_RUN_COPY", () => {
  const note = (requests?: string) =>
    SAMPLE_RUN_COPY.replayNote({
      recordedOn: "2026-08-25",
      phases: 3,
      seconds: 120,
      rate: "3 journeys/s",
      stepSeconds: 8,
      requests,
    });
  const parts = SAMPLE_RUN_COPY.summary({
    plain: "10.5 ms",
    fault: "364.9 ms",
    after: "8.4 ms",
    change: "+354.4 ms",
    delay: "50 ms",
    service: "productcatalogservice",
  });
  const summary = parts.map((p) => (typeof p === "string" ? p : p.service)).join("");

  it("builds the replay wording from its arguments", () => {
    expect(SAMPLE_RUN_COPY.replayCaption(3, 120)).toBe("3 × 120 s, replayed fast");
    expect(note()).toBe(
      "Replay of a run recorded on 2026-08-25: 3 × 120 s of browse load at 3 journeys/s, played back fast, 8 s per phase here.",
    );
    expect(note("2,495")).toContain("2,495 in all");
    expect(SAMPLE_RUN_COPY.replayCaption(2, 60)).toBe("2 × 60 s, replayed fast");
  });

  it("never says live, and never repeats the demo disclosure", () => {
    const words = [note("2,495"), summary, JSON.stringify(SAMPLE_RUN_COPY)].join(" ");
    expect(words).not.toMatch(/\blive\b/i);
    expect(words).not.toContain("No cluster is attached");
  });

  it("speaks of the p95 tail, not every browse request", () => {
    expect(summary).toContain("make up the p95 tail");
    expect(summary).toContain("+354.4 ms");
  });

  it("marks every mention of the service so it can be set in mono", () => {
    const marked = parts.filter((p) => typeof p !== "string");
    expect(marked).toEqual([
      { service: "productcatalogservice" },
      { service: "productcatalogservice" },
    ]);
    expect(parts.filter((p) => typeof p === "string").join("")).not.toContain(
      "productcatalogservice",
    );
  });
});
