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
  experimentsApi: {
    listExperimentsLenient: vi.fn(async () => []),
    workflowIdsForExperiment: vi.fn(() => []),
  },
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

import { experimentsApi, servicesApi } from "@/lib/api";
import { fetchDashboardPrometheusBundle } from "@/lib/prometheus";
import { Route } from "@/routes/dashboard";
import type { Experiment, SDKInstance } from "@/types/api";

const instance = (
  service: string,
  version: string,
  status: SDKInstance["status"] = "alive",
): SDKInstance => ({
  id: `${service}-1`,
  service,
  version,
  address: "10.0.0.1:50051",
  status,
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
    expect(await screen.findByText("all services · last 30m")).toBeTruthy();
    // Same range suffix as the other tiles.
    expect(screen.getAllByText("platform total · last 30m")).toHaveLength(2);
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
    // Eight tiles and both panels.
    expect(screen.getAllByText("Simulated")).toHaveLength(10);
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

  it("says Completed, never complete, with the status glyph and word", async () => {
    vi.mocked(experimentsApi.listExperimentsLenient).mockResolvedValueOnce([
      experiment("exp-a", "completed"),
      experiment("exp-b", "planned"),
      experiment("exp-c", "cancelled"),
    ]);
    renderDashboard();
    const table = await screen.findByRole("table", { name: "Recent experiments" });
    await within(table).findByText("Completed");
    expect(within(table).getByText("Planned")).toBeTruthy();
    expect(within(table).getByText("Cancelled")).toBeTruthy();
    expect(table.textContent).not.toMatch(/complete\b|planned|stopped/);
    const pill = within(table).getByText("Completed").closest("[data-status-kind]");
    expect(pill?.getAttribute("data-status-kind")).toBe("completed");
    expect(pill?.querySelector("svg")).not.toBeNull();
    // Each experiment links to its run.
    expect(within(table).getByRole("link", { name: "exp-a" }).getAttribute("href")).toBe(
      "/experiments/exp-a",
    );
    expect(screen.queryByText("Last 7 days")).toBeNull();
  });

  it("says last 1h for the 1h range", async () => {
    const user = userEvent.setup();
    renderDashboard();
    await screen.findByText("104");
    await user.click(screen.getByRole("radio", { name: "Last 1h" }));
    expect(await screen.findAllByText("platform total · last 1h")).toHaveLength(2);
    expect(screen.queryByText(/last 60m/)).toBeNull();
  });

  it("keeps every tile footer to one line", async () => {
    renderDashboard();
    await screen.findByText("104");
    const footers = document.querySelectorAll("[data-part=footer]");
    expect(footers.length).toBeGreaterThanOrEqual(8);
    for (const f of footers) {
      expect(f.className).toContain("truncate");
      expect(f.parentElement?.className).toContain("flex-nowrap");
      if (f.textContent) expect(f.getAttribute("title")).toBe(f.textContent);
    }
  });

  it("labels both panels Simulated in the mock build", async () => {
    env.isMock = true;
    renderDashboard();
    const heading = await screen.findByRole("heading", { level: 2, name: "Recent experiments" });
    expect(within(heading.parentElement as HTMLElement).getByText("Simulated")).toBeTruthy();
    const services = screen.getByText("Services");
    expect(within(services.parentElement as HTMLElement).getByText("Simulated")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/calls_total/);
  });

  it("lists the eleven services by status, then name, with whole req/s", async () => {
    const { REAL_SERVICES } = await import("@/lib/known-services");
    const names = [...REAL_SERVICES];
    vi.mocked(servicesApi.listSDKInstances).mockResolvedValueOnce(
      names.map((n) =>
        instance(n, "v0.4.0", n === "cartservice" ? "dead" : n === "adservice" ? "stale" : "alive"),
      ),
    );
    const rates = Object.fromEntries(names.map((n) => [n, 33.9]));
    vi.mocked(fetchDashboardPrometheusBundle).mockResolvedValue({
      requestRate: 104.2,
      requestRateRange: range(100, 104, 104.2),
      p99Latency: 148.26,
      p99LatencyRange: range(140, 150, 148.26),
      errorRate: 1.43,
      errorRateRange: range(1.2, 1.5, 1.43),
      cacheHitRate: 91.4,
      cacheHitRateRange: range(90, 92, 91.4),
      perServiceCallRate: rates,
    });
    renderDashboard();
    const list = await screen.findByRole("list", { name: "Services" });
    await within(list).findAllByText("34 req/s");
    expect(screen.getByText("11 services")).toBeTruthy();
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(11);
    const shown = rows.map((r) => r.querySelector(".font-mono")?.textContent);
    const healthy = names.filter((n) => n !== "cartservice" && n !== "adservice").sort();
    expect(shown).toEqual(["cartservice", "adservice", ...healthy]);
    // The status word is read before the name.
    expect(rows[0]?.textContent?.startsWith("Down")).toBe(true);
    expect(document.body.textContent).not.toMatch(/33\.90/);
    vi.mocked(fetchDashboardPrometheusBundle).mockReset();
  });

  it("keeps visually hidden text inside its own scroll areas, so the window never scrolls", async () => {
    renderDashboard();
    const table = await screen.findByRole("table", { name: "Recent experiments" });
    // Every scroll area on the page is a containing block for the absolute
    // sr-only text inside it (the table caption, the hidden status words).
    let el: HTMLElement | null = table;
    const scrollers: HTMLElement[] = [];
    while (el) {
      if (/overflow-y-auto/.test(el.className)) scrollers.push(el);
      el = el.parentElement;
    }
    expect(scrollers.length).toBeGreaterThan(0);
    for (const s of scrollers) expect(s.className.split(" ")).toContain("relative");
    const services = (await screen.findByText("Services")).closest(".rounded-lg") as HTMLElement;
    const list = services.querySelector(".overflow-y-auto") as HTMLElement;
    expect(list.className.split(" ")).toContain("relative");
  });

  describe("loading, empty and error states", () => {
    it("shows skeleton rows in both panels while they load, never a bare Loading…", async () => {
      vi.mocked(experimentsApi.listExperimentsLenient).mockImplementationOnce(
        () => new Promise(() => {}),
      );
      vi.mocked(servicesApi.listSDKInstances).mockImplementationOnce(() => new Promise(() => {}));
      renderDashboard();
      const table = await screen.findByRole("table", { name: "Recent experiments" });
      expect(table.parentElement?.getAttribute("aria-busy")).toBe("true");
      expect(table.querySelectorAll("tbody tr")).toHaveLength(3);
      const services = await screen.findByRole("list", { name: "Loading services" });
      expect(services.getAttribute("aria-busy")).toBe("true");
      expect(within(services).getAllByRole("listitem")).toHaveLength(4);
      expect(within(table).queryByText(/Loading/)).toBeNull();
      expect(within(services).queryByText(/Loading/)).toBeNull();
    });

    it("says there are no experiments yet when the list is empty", async () => {
      renderDashboard();
      const table = await screen.findByRole("table", { name: "Recent experiments" });
      expect(await within(table).findByText("No experiments yet.")).toBeTruthy();
      expect(within(table).queryByRole("alert")).toBeNull();
    });

    it("says it couldn't load experiments when the list fails", async () => {
      vi.mocked(experimentsApi.listExperimentsLenient).mockRejectedValueOnce(new Error("down"));
      renderDashboard();
      const table = await screen.findByRole("table", { name: "Recent experiments" });
      const alert = await within(table).findByRole("alert");
      expect(within(alert).getByText("Couldn't load experiments")).toBeTruthy();
      expect(within(table).queryByText("No experiments yet.")).toBeNull();
    });
  });
});

function experiment(id: string, status: Experiment["status"]): Experiment {
  return {
    id,
    name: id,
    status,
    phases: [],
    targeted_services: [],
    created_at: "2026-08-25T00:00:00Z",
  } as unknown as Experiment;
}
