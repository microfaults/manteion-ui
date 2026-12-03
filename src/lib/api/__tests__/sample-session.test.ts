/**
 * A9: the completed sample run survives a reload for the browser session.
 * Each "reload" is a fresh import of the engine; sessionStorage carries over.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Engine = typeof import("../mock-experiments");
type Fixtures = typeof import("../mock-fixtures");

let m: Engine;
let f: Fixtures;

async function load() {
  vi.resetModules();
  m = await import("../mock-experiments");
  f = await import("../mock-fixtures");
}

beforeEach(async () => {
  vi.useFakeTimers();
  await load();
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function runSampleToCompletion() {
  m.mockStart(f.SAMPLE_EXPERIMENT_ID);
  vi.advanceTimersByTime(3 * m.MOCK_PHASE_STEP_MS);
  expect(m.mockGet(f.SAMPLE_EXPERIMENT_ID).status).toBe("completed");
}

describe("the completed sample run for the session", () => {
  it("keeps the completed sample for the session", async () => {
    runSampleToCompletion();
    const before = m.mockGet(f.SAMPLE_EXPERIMENT_ID);
    await load();
    const after = m.mockGet(f.SAMPLE_EXPERIMENT_ID);
    expect(after.status).toBe("completed");
    expect(after.created_at).toBe(before.created_at);
    expect(after.started_at).toBe(before.started_at);
    expect(after.completed_at).toBe(before.completed_at);
    for (const p of after.phases) {
      expect(p.status).toBe("completed");
      expect(m.isRecordedPhase(p.id)).toBe(true);
      expect(m.isEngineDrivenPhase(p.id)).toBe(true);
      const rec = f.SAMPLE_RECORDED_RESULTS[p.name];
      expect(m.mockPhaseResultsFor(p.id)?.workflow_results[0]?.latency_p95_us).toBe(
        Math.round((rec?.p95_ms ?? 0) * 1000),
      );
    }
    expect(m.mockList().find((e) => e.id === f.SAMPLE_EXPERIMENT_ID)?.status).toBe("completed");
    const phases = m.mockListPhases().filter((p) => p.experiment_id === f.SAMPLE_EXPERIMENT_ID);
    expect(phases).toHaveLength(3);
    expect(phases.every((p) => p.status === "completed")).toBe(true);
  });

  it("clears it on restart", async () => {
    runSampleToCompletion();
    m.mockRestart(f.SAMPLE_EXPERIMENT_ID);
    expect(sessionStorage.getItem(m.SAMPLE_RUN_STORAGE_KEY)).toBeNull();
    await load();
    expect(m.mockGet(f.SAMPLE_EXPERIMENT_ID).status).toBe("planned");
  });

  it("clears it on delete", async () => {
    runSampleToCompletion();
    m.mockDelete(f.SAMPLE_EXPERIMENT_ID);
    expect(sessionStorage.getItem(m.SAMPLE_RUN_STORAGE_KEY)).toBeNull();
    await load();
    // A reload brings the fixture back, as before.
    expect(m.mockGet(f.SAMPLE_EXPERIMENT_ID).status).toBe("planned");
  });

  it("does not save a run that was stopped early", async () => {
    m.mockStart(f.SAMPLE_EXPERIMENT_ID);
    vi.advanceTimersByTime(m.MOCK_PHASE_STEP_MS);
    m.mockCancel(f.SAMPLE_EXPERIMENT_ID);
    expect(sessionStorage.getItem(m.SAMPLE_RUN_STORAGE_KEY)).toBeNull();
    await load();
    expect(m.mockGet(f.SAMPLE_EXPERIMENT_ID).status).toBe("planned");

    m.mockStart(f.SAMPLE_EXPERIMENT_ID);
    const first = m.mockGet(f.SAMPLE_EXPERIMENT_ID).phases[0];
    m.mockStopPhase(first?.id ?? "", "failed");
    expect(m.mockGet(f.SAMPLE_EXPERIMENT_ID).status).toBe("failed");
    expect(sessionStorage.getItem(m.SAMPLE_RUN_STORAGE_KEY)).toBeNull();
  });

  it("ignores corrupted JSON, an old version and foreign phase ids", async () => {
    runSampleToCompletion();
    const good = JSON.parse(sessionStorage.getItem(m.SAMPLE_RUN_STORAGE_KEY) ?? "{}");
    const bad = [
      "{not json",
      JSON.stringify({ ...good, v: 0 }),
      JSON.stringify({
        ...good,
        experiment: {
          ...good.experiment,
          phases: good.experiment.phases.map((p: { id: string }, i: number) =>
            i === 0 ? { ...p, id: "ph-other" } : p,
          ),
        },
      }),
      JSON.stringify({ ...good, experiment: { ...good.experiment, status: "running" } }),
      JSON.stringify({ ...good, experiment: { ...good.experiment, id: "exp-001" } }),
    ];
    for (const raw of bad) {
      sessionStorage.setItem(m.SAMPLE_RUN_STORAGE_KEY, raw);
      await load();
      const e = m.mockGet(f.SAMPLE_EXPERIMENT_ID);
      expect(e.status).toBe("planned");
      expect(e.phases.every((p) => p.status === "pending")).toBe(true);
      expect(e.phases.some((p) => m.isRecordedPhase(p.id))).toBe(false);
      // Invalid data is removed.
      expect(sessionStorage.getItem(m.SAMPLE_RUN_STORAGE_KEY)).toBeNull();
    }
  });

  it("works when sessionStorage throws", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    await load();
    expect(m.mockGet(f.SAMPLE_EXPERIMENT_ID).status).toBe("planned");
    runSampleToCompletion();
    await load();
    expect(m.mockGet(f.SAMPLE_EXPERIMENT_ID).status).toBe("planned");
  });
});
