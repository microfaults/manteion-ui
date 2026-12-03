import { RulesPage } from "@/components/rules/rules-page";
import { renderWithRouter } from "@/test-utils/render-with-router";
import type { Rule } from "@/types/api";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the API module before importing the route component
vi.mock("@/lib/api", () => ({
  faultsApi: { listFaultSpecs: vi.fn(async () => []) },
  rulesApi: {
    listRules: vi.fn(),
    updateRule: vi.fn(),
    createRule: vi.fn(),
    deleteRule: vi.fn(),
    getRule: vi.fn(),
  },
  servicesApi: {
    listSDKInstances: vi.fn().mockResolvedValue([]),
  },
}));

import { rulesApi } from "@/lib/api";

const MOCK_RULES: Rule[] = [
  {
    id: "r1",
    name: "hang-productcatalogservice",
    service: "productcatalog",
    enabled: true,
    priority: 100,
    mode: "inline",
    action: {
      type: "cachebox",
      cachebox: { mode: "replay", key_strategy: "exact" },
    },
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    match: {},
  },
  {
    id: "r2",
    name: "cart-ingress-500",
    service: "cartservice",
    enabled: false,
    priority: 90,
    mode: "inline",
    action: { type: "fault_spec", fault_spec_id: "spec-inline-http-error" },
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    match: {},
  },
];

function renderRulesPage(path = "/") {
  return renderWithRouter(<RulesPage />, path);
}

const rowOf = (name: string) => screen.getByText(name).closest("tr") as HTMLElement;

describe("RulesPage list", () => {
  beforeEach(() => {
    vi.mocked(rulesApi.listRules).mockResolvedValue(MOCK_RULES);
    vi.mocked(rulesApi.getRule).mockImplementation(async (id: string) => {
      const rule = MOCK_RULES.find((r) => r.id === id);
      if (!rule) throw new Error("not found");
      return rule;
    });
  });

  it("shows loading state initially", async () => {
    vi.mocked(rulesApi.listRules).mockImplementation(() => new Promise(() => {}));
    renderRulesPage();
    expect(await screen.findByText("Loading…")).toBeTruthy();
  });

  it("renders rule names after load", async () => {
    renderRulesPage();
    expect(await screen.findByText("hang-productcatalogservice")).toBeTruthy();
    expect(screen.getByText("cart-ingress-500")).toBeTruthy();
  });

  it("shows count summary", async () => {
    renderRulesPage();
    await screen.findByText("hang-productcatalogservice");
    expect(screen.getByText(/2 total · 1 enabled/)).toBeTruthy();
  });

  it("labels a cache-box rule by its mode", async () => {
    renderRulesPage();
    await screen.findByText("hang-productcatalogservice");
    expect(screen.getByText("cachebox · replay")).toBeTruthy();
    expect(screen.queryByText("cachebox · cachebox")).toBeNull();
  });

  it("shows error state when fetch fails", async () => {
    vi.mocked(rulesApi.listRules).mockRejectedValue(new Error("network error"));
    renderRulesPage();
    expect(await screen.findByText(/Could not reach manteion/)).toBeTruthy();
  });

  it("filters rules by search term", async () => {
    const user = userEvent.setup();
    renderRulesPage();
    await screen.findByText("hang-productcatalogservice");
    await user.type(screen.getByPlaceholderText("Search rules…"), "cart");
    expect(screen.queryByText("hang-productcatalogservice")).toBeNull();
    expect(screen.getByText("cart-ingress-500")).toBeTruthy();
  });

  it("shows empty state when search has no matches", async () => {
    const user = userEvent.setup();
    renderRulesPage();
    await screen.findByText("hang-productcatalogservice");
    await user.type(screen.getByPlaceholderText("Search rules…"), "zzznomatch");
    expect(screen.getByText(/No rules match your search/)).toBeTruthy();
  });

  it("opens a rule from its row and puts it in the URL", async () => {
    const user = userEvent.setup();
    const { router } = renderRulesPage();
    await screen.findByText("cart-ingress-500");
    await user.click(rowOf("cart-ingress-500"));
    expect(router.state.location.search).toMatchObject({ selected: "r2" });
    const panel = screen.getByRole("region", { name: "Details" });
    expect(await within(panel).findByDisplayValue("cart-ingress-500")).toBeTruthy();
    expect(document.title).toBe("Rules · Manteion");
  });

  it("opens with Enter and closes back to the row", async () => {
    const user = userEvent.setup();
    const { router } = renderRulesPage();
    await screen.findByText("cart-ingress-500");
    const row = rowOf("cart-ingress-500");
    row.focus();
    await user.keyboard("{Enter}");
    const panel = await screen.findByRole("region", { name: "Details" });
    await within(panel).findByDisplayValue("cart-ingress-500");
    await user.click(within(panel).getByRole("button", { name: "Close panel" }));
    await waitFor(() => expect(screen.queryByRole("region", { name: "Details" })).toBeNull());
    expect(router.state.location.search).not.toHaveProperty("selected");
    expect(document.activeElement).toBe(rowOf("cart-ingress-500"));
  });

  it("closes on Escape", async () => {
    const user = userEvent.setup();
    renderRulesPage("/?selected=r1");
    const panel = await screen.findByRole("region", { name: "Details" });
    await within(panel).findByDisplayValue("hang-productcatalogservice");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("region", { name: "Details" })).toBeNull());
  });

  it("reopens the rule named in the URL", async () => {
    renderRulesPage("/?selected=r2");
    const panel = await screen.findByRole("region", { name: "Details" });
    expect(await within(panel).findByDisplayValue("cart-ingress-500")).toBeTruthy();
  });

  it("keeps Space on a row's switch with the switch", async () => {
    vi.mocked(rulesApi.updateRule).mockResolvedValue(MOCK_RULES[1] as Rule);
    const user = userEvent.setup();
    const { router } = renderRulesPage();
    await screen.findByText("cart-ingress-500");
    const toggle = screen.getByRole("switch", { name: "Enable cart-ingress-500" });
    toggle.focus();
    await user.keyboard(" ");
    await waitFor(() => expect(rulesApi.updateRule).toHaveBeenCalled());
    expect(router.state.location.search).not.toHaveProperty("selected");
    expect(screen.queryByRole("region", { name: "Details" })).toBeNull();
  });

  it("opens a draft for New rule and returns focus to the button on close", async () => {
    const user = userEvent.setup();
    const { router } = renderRulesPage();
    await screen.findByText("cart-ingress-500");
    const button = screen.getByRole("button", { name: "New rule" });
    await user.click(button);
    expect(router.state.location.search).toMatchObject({ selected: "new" });
    const panel = screen.getByRole("region", { name: "Details" });
    expect(within(panel).getByRole("heading", { name: "New rule" })).toBeTruthy();
    await user.click(within(panel).getByRole("button", { name: "Close panel" }));
    await waitFor(() => expect(screen.queryByRole("region", { name: "Details" })).toBeNull());
    expect(document.activeElement).toBe(button);
  });

  it("lets the delete dialog take Escape first", async () => {
    const user = userEvent.setup();
    renderRulesPage("/?selected=r2");
    const panel = await screen.findByRole("region", { name: "Details" });
    await within(panel).findByDisplayValue("cart-ingress-500");
    await user.click(within(panel).getByRole("button", { name: "Delete" }));
    expect(await screen.findByRole("alertdialog")).toBeTruthy();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("region", { name: "Details" })).toBeTruthy();
  });

  it("closes without forcing focus when the open row was searched away", async () => {
    const user = userEvent.setup();
    renderRulesPage("/?selected=r2");
    const panel = await screen.findByRole("region", { name: "Details" });
    await within(panel).findByDisplayValue("cart-ingress-500");
    const search = screen.getByPlaceholderText("Search rules…");
    await user.type(search, "hang");
    expect(screen.queryByText("cart-ingress-500", { selector: "div" })).toBeNull();
    fireEvent.click(within(panel).getByRole("button", { name: "Close panel" }));
    await waitFor(() => expect(screen.queryByRole("region", { name: "Details" })).toBeNull());
    expect(document.activeElement).not.toBe(document.body);
  });
});
