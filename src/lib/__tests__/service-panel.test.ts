import { buildServicesPanelRows, formatVersion } from "@/lib/service-panel";
import type { SDKInstance } from "@/types/api";
import { describe, expect, it } from "vitest";

describe("formatVersion", () => {
  it("prints exactly one leading v", () => {
    expect(formatVersion("v0.4.0")).toBe("v0.4.0");
    expect(formatVersion("0.4.2")).toBe("v0.4.2");
  });
});

const inst = (service: string, status: SDKInstance["status"]): SDKInstance => ({
  id: `${service}-1`,
  service,
  version: "v0.4.0",
  address: "10.0.0.1:50051",
  status,
  registered_at: "2026-08-25T00:00:00Z",
  last_poll_at: "2026-08-25T00:00:00Z",
});

describe("buildServicesPanelRows", () => {
  const ok = { ratesLoading: false, ratesError: false };

  it("sorts by status (down, degraded, unknown, healthy), then by name", () => {
    const { rows, total } = buildServicesPanelRows(
      [
        inst("frontend", "alive"),
        inst("cartservice", "alive"),
        inst("adservice", "stale"),
        inst("emailservice", "dead"),
      ],
      ["zz-traffic-only"],
      {},
      ok,
    );
    expect(total).toBe(5);
    expect(rows.map((r) => r.name)).toEqual([
      "emailservice",
      "adservice",
      "zz-traffic-only",
      "cartservice",
      "frontend",
    ]);
  });

  it("prints whole req/s, and a dash while rates load", () => {
    const rows = buildServicesPanelRows(
      [inst("cartservice", "alive")],
      [],
      { cartservice: 33.9 },
      ok,
    ).rows;
    expect(rows[0]?.hint).toBe("34 req/s");
    const loading = buildServicesPanelRows([inst("cartservice", "alive")], [], undefined, {
      ratesLoading: true,
      ratesError: false,
    }).rows;
    expect(loading[0]?.hint).toBe("—");
  });
});
