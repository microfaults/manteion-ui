import {
  grafanaBaseUrl,
  grafanaDashboardUrl,
  grafanaEmbedAllowed,
  grafanaPanelSrc,
} from "@/lib/grafana";
import { afterEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ isMock: false }));
vi.mock("@/lib/env", () => ({
  get IS_MOCK() {
    return env.isMock;
  },
}));

afterEach(() => {
  env.isMock = false;
  vi.unstubAllEnvs();
});

describe("grafana gate", () => {
  it("gives no base URL in the mock build, even when VITE_GRAFANA_URL is set", () => {
    env.isMock = true;
    vi.stubEnv("VITE_GRAFANA_URL", "http://grafana.test");
    expect(grafanaBaseUrl()).toBeUndefined();
  });

  it("reads VITE_GRAFANA_URL in operator builds", () => {
    vi.stubEnv("VITE_GRAFANA_URL", "http://grafana.test");
    expect(grafanaBaseUrl()).toBe("http://grafana.test");
    vi.stubEnv("VITE_GRAFANA_URL", "");
    expect(grafanaBaseUrl()).toBeUndefined();
  });

  it("allows embedding only in operator builds with VITE_GRAFANA_EMBED=true", () => {
    vi.stubEnv("VITE_GRAFANA_EMBED", "true");
    expect(grafanaEmbedAllowed()).toBe(true);
    env.isMock = true;
    expect(grafanaEmbedAllowed()).toBe(false);
    env.isMock = false;
    vi.stubEnv("VITE_GRAFANA_EMBED", "false");
    expect(grafanaEmbedAllowed()).toBe(false);
  });
});

const window = { from: "2026-09-12T19:41:00Z", to: "2026-09-12T19:44:30Z" };

describe("grafana links", () => {
  it("deep-links the dashboard pinned to the experiment window", () => {
    const url = grafanaDashboardUrl("http://localhost:3300/", "p99-latency", window);
    expect(url).toBe(
      `http://localhost:3300/d/atropos-overview?orgId=1&viewPanel=5&from=${Date.parse(window.from)}&to=${Date.parse(window.to)}`,
    );
    expect(grafanaDashboardUrl(undefined, "p99-latency")).toBeUndefined();
  });

  it("only builds an iframe src when embedding is allowed — VM1's Grafana answers X-Frame-Options: deny", () => {
    expect(grafanaPanelSrc("http://localhost:3300", "requests-sec", window, false)).toBeUndefined();
    expect(grafanaPanelSrc("http://localhost:3300", "requests-sec", window, true)).toMatch(
      /^http:\/\/localhost:3300\/d-solo\/atropos-overview\?orgId=1&panelId=3&theme=dark&from=\d+&to=\d+$/,
    );
    expect(
      grafanaPanelSrc("http://localhost:3300", "cache-hit-rate", window, true),
    ).toBeUndefined();
  });
});
