import { renderWithRouter } from "@/test-utils/render-with-router";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { JSX } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ isMock: false }));
vi.mock("@/lib/env", () => ({
  get IS_MOCK() {
    return env.isMock;
  },
}));

const range = (...values: number[]) => values.map((value, i) => ({ ts: i * 60_000, value }));

vi.mock("@/lib/api", () => ({
  experimentsApi: { listExperimentsLenient: vi.fn(async () => []) },
  faultsApi: { listFaultSpecs: vi.fn(async () => []) },
  rulesApi: { listRules: vi.fn(async () => []) },
  servicesApi: { listSDKInstances: vi.fn(async () => []) },
}));

vi.mock("@/lib/prometheus", () => ({
  fetchDashboardPrometheusBundle: vi.fn(async () => ({
    requestRate: 104.2,
    requestRateRange: range(100, 104, 104.2),
    p99Latency: 148.26,
    p99LatencyRange: range(140, 150, 148.26),
    errorRate: 1.43,
    errorRateRange: range(1.2, 1.5, 1.43),
    cacheHitRate: 91.4,
    cacheHitRateRange: range(90, 92, 91.4),
    perServiceCallRate: {},
  })),
  fetchServiceNamesFromMetrics: vi.fn(async () => []),
}));

import { servicesApi } from "@/lib/api";
import { fetchDashboardPrometheusBundle } from "@/lib/prometheus";
import { Route } from "@/routes/dashboard";
import type { SDKInstance } from "@/types/api";

const instance = (service: string, version: string): SDKInstance => ({
  id: `${service}-1`,
  service,
  version,
  address: "10.0.0.1:50051",
  status: "alive",
  registered_at: "2026-08-25T00:00:00Z",
  last_poll_at: "2026-08-25T00:00:00Z",
});

afterEach(() => {
  env.isMock = false;
  vi.unstubAllEnvs();
});

const renderDashboard = () => {
  const Dashboard = Route.options.component as () => JSX.Element;
  return renderWithRouter(<Dashboard />);
};

describe("Dashboard", () => {
  it("labels the cache-hit tile as covering every service over the chart range", async () => {
    const Dashboard = Route.options.component as () => JSX.Element;
    renderWithRouter(<Dashboard />);
    expect(await screen.findByText("Cache-box hit rate")).toBeTruthy();
    expect(await screen.findByText("cache-box replay · all services · last 30m")).toBeTruthy();
    // Same range suffix as the other tiles.
    expect(screen.getByText("platform total · last 30m")).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([
      "Dashboard",
    ]);
    expect(document.title).toBe("Dashboard · Manteion");
  });

  it("names each service in full and prints each version with one v", async () => {
    vi.mocked(servicesApi.listSDKInstances).mockResolvedValueOnce([
      instance("cartservice", "v0.4.0"),
      instance("productcatalogservice", "0.4.2"),
    ]);
    const Dashboard = Route.options.component as () => JSX.Element;
    renderWithRouter(<Dashboard />);
    expect(await screen.findByText("productcatalogservice")).toBeTruthy();
    expect(screen.getByText("cartservice")).toBeTruthy();
    expect(screen.queryByText("productcatalog")).toBeNull();
    expect(screen.getByText("v0.4.0")).toBeTruthy();
    expect(screen.getByText("v0.4.2")).toBeTruthy();
    expect(screen.queryByText(/vv/)).toBeNull();
  });

  it("mock build: simulated tiles, no Grafana, no Live", async () => {
    env.isMock = true;
    vi.stubEnv("VITE_GRAFANA_URL", "http://grafana.test");
    renderDashboard();
    expect(await screen.findByText("104")).toBeTruthy();
    expect(screen.getAllByText("Simulated")).toHaveLength(8);
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toContain("Observability");
    expect(headings.some((h) => h?.includes("Live"))).toBe(false);
    expect(screen.getByText("online-boutique namespace")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/grafana/i);
    expect(
      screen.queryAllByRole("link").filter((a) => /grafana/i.test(a.getAttribute("href") ?? "")),
    ).toEqual([]);
    const group = screen.getByRole("radiogroup", { name: "Time range" });
    expect(
      within(group)
        .getAllByRole("radio")
        .map((r) => r.textContent),
    ).toEqual(["Last 5m", "Last 15m", "Last 30m", "Last 1h"]);
    expect(screen.queryByRole("button", { name: "Live" })).toBeNull();
    expect(screen.getByText("req/s")).toBeTruthy();
    expect(screen.getByText("148.3")).toBeTruthy();
    expect(screen.getByText("ms")).toBeTruthy();
    expect(screen.getByText("1.4%")).toBeTruthy();
    expect(screen.getByText("91%")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/RPS/);
  });

  it("operator build: Grafana links only with VITE_GRAFANA_URL", async () => {
    vi.stubEnv("VITE_GRAFANA_URL", "http://grafana.test");
    const { unmount } = renderDashboard();
    expect(await screen.findByText("104")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "Open in Grafana" })).toHaveLength(4);
    expect(screen.getByRole("heading", { level: 2, name: "Live observability" })).toBeTruthy();
    expect(screen.getByText("Prometheus · online-boutique namespace")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Live" })).toBeTruthy();
    expect(screen.queryByText("Simulated")).toBeNull();
    unmount();

    vi.stubEnv("VITE_GRAFANA_URL", "");
    renderDashboard();
    expect(await screen.findByText("104")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Open in Grafana" })).toBeNull();
    expect(document.body.textContent).not.toMatch(/grafana/i);
  });

  it("operator build: Live turns on and off", async () => {
    const user = userEvent.setup();
    renderDashboard();
    const live = await screen.findByRole("button", { name: "Live" });
    expect(live.getAttribute("aria-pressed")).toBe("false");
    await user.click(live);
    expect(live.getAttribute("aria-pressed")).toBe("true");
    for (const r of screen.getAllByRole("radio"))
      expect(r.getAttribute("aria-checked")).toBe("false");
    await user.click(live);
    expect(live.getAttribute("aria-pressed")).toBe("false");
  });

  it("operator build: a tile with no value says No data instead of a zero", async () => {
    vi.mocked(fetchDashboardPrometheusBundle).mockResolvedValueOnce({
      requestRate: Number.NaN,
      requestRateRange: [],
      p99Latency: 148.26,
      p99LatencyRange: range(140, 150, 148.26),
      errorRate: 1.43,
      errorRateRange: range(1.2, 1.5, 1.43),
      cacheHitRate: 91.4,
      cacheHitRateRange: range(90, 92, 91.4),
      perServiceCallRate: {},
    });
    renderDashboard();
    expect(await screen.findByText("148.3")).toBeTruthy();
    expect(screen.getAllByRole("img", { name: "No data" })).toHaveLength(1);
    expect(screen.getByText("No data for this range")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/0 RPS|RPS/);
  });
});
