import { ServicesPage } from "@/components/services/services-page";
import { renderWithRouter } from "@/test-utils/render-with-router";
import type { SDKInstance, SDKInstanceDetail } from "@/types/api";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  servicesApi: {
    listSDKInstances: vi.fn(),
    getSDKInstance: vi.fn(),
    killSwitch: vi.fn(),
  },
  rulesApi: {
    listRules: vi.fn(),
    updateRule: vi.fn(),
  },
}));
import { rulesApi, servicesApi } from "@/lib/api";

const INSTANCES: SDKInstance[] = [
  {
    id: "cart-sdk-j7k8l",
    service: "cartservice",
    version: "v0.4.0",
    address: "10.0.0.31:50051",
    registered_at: "2026-11-01T00:00:00Z",
    last_poll_at: "2026-11-16T00:00:00Z",
    status: "alive",
  },
  {
    id: "frontend-sdk-a1b2c",
    service: "frontend",
    version: "v0.4.0",
    address: "10.0.0.32:8080",
    registered_at: "2026-11-01T00:00:00Z",
    last_poll_at: "2026-11-16T00:00:00Z",
    status: "alive",
  },
];

const detailOf = (inst: SDKInstance): SDKInstanceDetail => ({
  ...inst,
  observed_errors: [],
  active_rule_ids: [],
  recent_run_ids: [],
});

const rowOf = (id: string) => screen.getByText(id).closest("tr") as HTMLElement;

describe("ServicesPage", () => {
  beforeEach(() => {
    vi.mocked(servicesApi.listSDKInstances).mockResolvedValue(INSTANCES);
    vi.mocked(servicesApi.getSDKInstance).mockImplementation(async (id: string) => {
      const inst = INSTANCES.find((i) => i.id === id);
      if (!inst) throw new Error("not found");
      return detailOf(inst);
    });
    vi.mocked(rulesApi.listRules).mockResolvedValue([]);
  });

  it("shows no panel until an instance is opened", async () => {
    renderWithRouter(<ServicesPage />);
    await screen.findByText("cart-sdk-j7k8l");
    expect(screen.queryByRole("region", { name: "Details" })).toBeNull();
    expect(document.title).toBe("Services · Manteion");
  });

  it("opens an instance from its row and closes back to it", async () => {
    const user = userEvent.setup();
    const { router } = renderWithRouter(<ServicesPage />);
    await screen.findByText("cart-sdk-j7k8l");
    await user.click(rowOf("cart-sdk-j7k8l"));
    expect(router.state.location.search).toMatchObject({ selected: "cart-sdk-j7k8l" });
    const panel = screen.getByRole("region", { name: "Details" });
    expect(within(panel).getByRole("heading", { level: 2, name: "cartservice" })).toBeTruthy();
    await user.click(within(panel).getByRole("button", { name: "Close panel" }));
    await waitFor(() => expect(screen.queryByRole("region", { name: "Details" })).toBeNull());
    expect(router.state.location.search).not.toHaveProperty("selected");
    expect(document.activeElement).toBe(rowOf("cart-sdk-j7k8l"));
  });

  it("reopens the instance named in the URL", async () => {
    renderWithRouter(<ServicesPage />, "/?selected=frontend-sdk-a1b2c");
    const panel = await screen.findByRole("region", { name: "Details" });
    expect(await within(panel).findByText("10.0.0.32:8080")).toBeTruthy();
  });

  it("shows Instance not found with Clear selection for an unknown id, never the mock error", async () => {
    const user = userEvent.setup();
    const { router } = renderWithRouter(<ServicesPage />, "/?selected=nope");
    const panel = await screen.findByRole("region", { name: "Details" });
    expect(
      await within(panel).findByRole("heading", { level: 2, name: "Instance not found" }),
    ).toBeTruthy();
    expect(panel.textContent).toContain("nope");
    expect(panel.textContent).not.toMatch(/Mock|not found:|—/);
    expect(servicesApi.getSDKInstance).not.toHaveBeenCalledWith("nope");
    await user.click(within(panel).getByRole("button", { name: "Clear selection" }));
    await waitFor(() => expect(router.state.location.search).not.toHaveProperty("selected"));
    expect(screen.queryByRole("region", { name: "Details" })).toBeNull();
  });

  it("keeps only the instance and its status below 900px", async () => {
    renderWithRouter(<ServicesPage />);
    await screen.findByText("cart-sdk-j7k8l");
    const heads = screen.getAllByRole("columnheader");
    const hidden = heads.filter((h) => h.className.includes("max-nav:hidden"));
    expect(hidden.map((h) => h.textContent)).toEqual(["Version", "Last poll"]);
    const cells = rowOf("cart-sdk-j7k8l").querySelectorAll("td");
    expect([...cells].filter((c) => c.className.includes("max-nav:hidden"))).toHaveLength(2);
  });

  it("shows skeleton rows while the instances load, never a bare Loading…", async () => {
    vi.mocked(servicesApi.listSDKInstances).mockImplementation(() => new Promise(() => {}));
    renderWithRouter(<ServicesPage />);
    const header = await screen.findByRole("columnheader", { name: /instance/i });
    const table = header.closest("table") as HTMLElement;
    expect(table.getAttribute("aria-busy")).toBe("true");
    expect(table.querySelectorAll("tbody tr").length).toBeGreaterThan(0);
    expect(screen.queryByText(/Loading/)).toBeNull();
  });

  it("shows a skeleton panel for a selected id while the list loads", async () => {
    vi.mocked(servicesApi.listSDKInstances).mockImplementation(() => new Promise(() => {}));
    renderWithRouter(<ServicesPage />, "/?selected=frontend-sdk-a1b2c");
    expect(await screen.findByRole("heading", { name: "frontend-sdk-a1b2c" })).toBeTruthy();
    await waitFor(() => expect(document.querySelector("[aria-busy=true].grid")).not.toBeNull());
    expect(screen.queryByText("Instance not found")).toBeNull();
    expect(servicesApi.getSDKInstance).not.toHaveBeenCalled();
  });

  it("keeps the instance panel when the list fails, so a known id still opens", async () => {
    vi.mocked(servicesApi.listSDKInstances).mockRejectedValue(new Error("network down"));
    renderWithRouter(<ServicesPage />, "/?selected=frontend-sdk-a1b2c");
    await waitFor(() =>
      expect(servicesApi.getSDKInstance).toHaveBeenCalledWith("frontend-sdk-a1b2c"),
    );
    expect(screen.queryByText("Instance not found")).toBeNull();
  });
});
