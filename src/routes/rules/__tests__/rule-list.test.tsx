import { RulesPage } from "@/components/rules/rules-page";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { pickOption } from "@/test-utils/select";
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
  {
    id: "r3",
    name: "shipping-cpu-stress",
    service: "shippingservice",
    enabled: true,
    priority: 60,
    mode: "background",
    action: { type: "fault_spec", fault_spec_id: "spec-resource-cpu-80" },
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    match: {},
  },
];

function renderRulesPage(path = "/") {
  return renderWithRouter(<RulesPage />, path);
}

const rowOf = (name: string) => screen.getByText(name).closest("tr") as HTMLElement;

const order = () =>
  Array.from(document.querySelectorAll("tbody tr[data-row-id]")).map((r) =>
    r.getAttribute("data-row-id"),
  );

describe("RulesPage list", () => {
  beforeEach(() => {
    vi.mocked(rulesApi.listRules).mockResolvedValue(MOCK_RULES);
    vi.mocked(rulesApi.getRule).mockImplementation(async (id: string) => {
      const rule = MOCK_RULES.find((r) => r.id === id);
      if (!rule) throw new Error("not found");
      return rule;
    });
  });

  it("shows skeleton rows, never a bare Loading…, while rules load", async () => {
    vi.mocked(rulesApi.listRules).mockImplementation(() => new Promise(() => {}));
    renderRulesPage();
    const header = await screen.findByRole("columnheader", { name: "Rule" });
    expect(screen.queryByText(/Loading/)).toBeNull();
    const table = header.closest("table") as HTMLElement;
    expect(table.parentElement?.getAttribute("aria-busy")).toBe("true");
    expect(within(table).getAllByRole("row")).toHaveLength(7);
  });

  it("renders rule names after load", async () => {
    renderRulesPage();
    expect(await screen.findByText("hang-productcatalogservice")).toBeTruthy();
    expect(screen.getByText("cart-ingress-500")).toBeTruthy();
  });

  it("shows count summary", async () => {
    renderRulesPage();
    await screen.findByText("hang-productcatalogservice");
    expect(screen.getByText("3 rules")).toBeTruthy();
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
    expect(await screen.findByText("Couldn't load rules")).toBeTruthy();
    expect(screen.getByText(/Could not reach manteion/)).toBeTruthy();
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
    expect(screen.getByText("No rules match “zzznomatch”.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(order()).toEqual(["r2", "r1", "r3"]);
  });

  it("sorts by name by default, with no sort in the URL", async () => {
    const { router } = renderRulesPage();
    await screen.findByText("cart-ingress-500");
    const th = screen.getByRole("columnheader", { name: "Rule" });
    expect(th.getAttribute("aria-sort")).toBe("ascending");
    expect(order()[0]).toBe("r2");
    expect(order()).toEqual(["r2", "r1", "r3"]);
    expect(router.state.location.search).not.toHaveProperty("sort");
  });

  it("sorts by rule name from the column header and keeps the order in the URL", async () => {
    const user = userEvent.setup();
    const { router } = renderRulesPage();
    await screen.findByText("cart-ingress-500");
    const th = screen.getByRole("columnheader", { name: "Rule" });
    // Default ascending → descending → back to the default (no params).
    await user.click(within(th).getByRole("button", { name: "Rule" }));
    expect(order()).toEqual(["r3", "r1", "r2"]);
    expect(th.getAttribute("aria-sort")).toBe("descending");
    expect(router.state.location.search).toMatchObject({ sort: "name", dir: "desc" });
    await user.click(within(th).getByRole("button", { name: "Rule" }));
    expect(order()).toEqual(["r2", "r1", "r3"]);
    expect(th.getAttribute("aria-sort")).toBe("ascending");
    expect(router.state.location.search).not.toHaveProperty("sort");
    expect(router.state.location.search).not.toHaveProperty("dir");
  });

  it("shows only the rule and its switch below 900px", async () => {
    renderRulesPage();
    await screen.findByText("cart-ingress-500");
    for (const name of ["Service", "Target", "Match priority"]) {
      expect(screen.getByRole("columnheader", { name }).className).toContain("max-nav:hidden");
    }
    for (const name of ["Rule", "Status"]) {
      expect(screen.getByRole("columnheader", { name }).className).not.toContain("max-nav:hidden");
    }
    // Narrow, the rule cell's second line carries the service instead.
    const narrow = within(rowOf("cart-ingress-500")).getAllByText("cartservice");
    expect(narrow.some((el) => el.className.includes("nav:hidden"))).toBe(true);
  });

  it("shows a form skeleton, never a bare Loading…, while a rule loads", async () => {
    vi.mocked(rulesApi.getRule).mockImplementation(() => new Promise(() => {}));
    renderRulesPage("/?selected=r2");
    const panel = await screen.findByRole("region", { name: "Details" });
    expect(within(panel).getByTestId("rule-form-skeleton")).toBeTruthy();
    expect(within(panel).queryByText(/Loading/)).toBeNull();
  });

  it("filters by service from the toolbar, keeps the filter in the URL and counts what is shown", async () => {
    const user = userEvent.setup();
    const { router } = renderRulesPage();
    await screen.findByText("cart-ingress-500");
    await pickOption(
      user,
      screen.getByRole("combobox", { name: "Filter by service" }),
      "cartservice",
    );
    await waitFor(() => expect(order()).toEqual(["r2"]));
    expect(router.state.location.search).toMatchObject({ service: "cartservice" });
    const count = screen.getByText("1 of 3 rules");
    expect(count.getAttribute("aria-live")).toBe("polite");
  });

  it("restores sort and filter from the URL", async () => {
    renderRulesPage("/?sort=name&dir=desc&service=cartservice");
    await screen.findByText("cart-ingress-500");
    expect(order()).toEqual(["r2"]);
    expect(screen.getByRole("columnheader", { name: "Rule" }).getAttribute("aria-sort")).toBe(
      "descending",
    );
    expect(screen.getByText("1 of 3 rules")).toBeTruthy();
  });

  it("ignores sort and filter values it does not know", async () => {
    renderRulesPage("/?sort=priority&dir=sideways&service=");
    await screen.findByText("cart-ingress-500");
    // Unknown values fall back to the default: name ascending, every service.
    expect(order()).toEqual(["r2", "r1", "r3"]);
    expect(screen.getByText("3 rules")).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Rule" }).getAttribute("aria-sort")).toBe(
      "ascending",
    );
    for (const th of screen.getAllByRole("columnheader")) {
      if (th.textContent === "Rule") continue;
      const sort = th.getAttribute("aria-sort");
      if (sort !== null) expect(sort).toBe("none");
    }
  });

  it("keeps sort and filter when a rule opens and closes", async () => {
    const user = userEvent.setup();
    const { router } = renderRulesPage("/?sort=name&dir=asc&service=cartservice");
    await screen.findByText("cart-ingress-500");
    await user.click(rowOf("cart-ingress-500"));
    expect(router.state.location.search).toMatchObject({
      selected: "r2",
      sort: "name",
      dir: "asc",
      service: "cartservice",
    });
    const panel = screen.getByRole("region", { name: "Details" });
    await within(panel).findByDisplayValue("cart-ingress-500");
    await user.click(within(panel).getByRole("button", { name: "Close panel" }));
    await waitFor(() => expect(router.state.location.search).not.toHaveProperty("selected"));
    expect(router.state.location.search).toMatchObject({
      sort: "name",
      dir: "asc",
      service: "cartservice",
    });
  });

  it("names the filters when nothing matches, and clears them", async () => {
    const user = userEvent.setup();
    const { router } = renderRulesPage("/?service=cartservice");
    await screen.findByText("cart-ingress-500");
    const search = screen.getByPlaceholderText("Search rules…");
    await user.type(search, "zzz");
    const title = screen.getByText(
      (_, el) => el?.textContent === "No rules match “zzz” in cartservice.",
    );
    expect(within(title).getByText("cartservice").className).toContain("font-mono");
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect((search as HTMLInputElement).value).toBe("");
    await waitFor(() => expect(router.state.location.search).not.toHaveProperty("service"));
    expect(order()).toEqual(["r2", "r1", "r3"]);
  });

  it("offers New rule when there are no rules", async () => {
    vi.mocked(rulesApi.listRules).mockResolvedValue([]);
    const user = userEvent.setup();
    const { router } = renderRulesPage();
    const empty = await screen.findByText("No rules yet.");
    const table = empty.closest("table") as HTMLElement;
    expect(table).toBeTruthy();
    await user.click(within(table).getByRole("button", { name: "New rule" }));
    expect(router.state.location.search).toMatchObject({ selected: "new" });
  });

  it("keeps a click on a row's switch with the switch", async () => {
    vi.mocked(rulesApi.updateRule).mockResolvedValue(MOCK_RULES[1] as Rule);
    const user = userEvent.setup();
    const { router } = renderRulesPage();
    await screen.findByText("cart-ingress-500");
    vi.mocked(rulesApi.updateRule).mockClear();
    await user.click(screen.getByRole("switch", { name: "Enable cart-ingress-500" }));
    await waitFor(() => expect(rulesApi.updateRule).toHaveBeenCalledTimes(1));
    expect(router.state.location.search).not.toHaveProperty("selected");
    expect(screen.queryByRole("region", { name: "Details" })).toBeNull();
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
