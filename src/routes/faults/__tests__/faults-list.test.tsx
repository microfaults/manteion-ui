import { FaultsPage } from "@/components/faults/faults-page";
import { validateFaultsSearch } from "@/components/faults/faults-search";
import { faultsApi } from "@/lib/api";
import { renderWithRouter } from "@/test-utils/render-with-router";
import type { FaultSpec, Rule } from "@/types/api";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const inline = (id: string): FaultSpec => ({
  id,
  name: id,
  category: "inline",
  fault_type: "latency",
  params: { delay: "50ms" },
  created_at: "2026-08-25T00:00:00Z",
});

const SPECS: FaultSpec[] = [
  inline("spec-thrice"),
  inline("spec-once"),
  inline("spec-none"),
  {
    id: "net-rst",
    name: "net-rst",
    category: "network",
    fault_type: "rst",
    params: {},
    created_at: "2026-08-25T00:00:00Z",
  },
  {
    id: "net-blackhole",
    name: "net-blackhole",
    category: "network",
    fault_type: "blackhole",
    params: {},
    created_at: "2026-08-25T00:00:00Z",
  },
];

const ruleUsing = (id: string, specId: string): Rule => ({
  id,
  name: id,
  service: "productcatalogservice",
  enabled: true,
  priority: 50,
  mode: "inline",
  action: { type: "fault_spec", fault_spec_id: specId },
  match: {},
  created_at: "2026-08-25T00:00:00Z",
  updated_at: "2026-08-25T00:00:00Z",
});

const RULES: Rule[] = [
  ruleUsing("r1", "spec-once"),
  ruleUsing("r2", "spec-thrice"),
  ruleUsing("r3", "spec-thrice"),
  ruleUsing("r4", "spec-thrice"),
];

vi.mock("@/lib/api", () => ({
  faultsApi: {
    listFaultSpecs: vi.fn(async () => SPECS),
    getFaultSpec: vi.fn(async (id: string) => SPECS.find((s) => s.id === id)),
    getFaultCatalog: vi.fn(async () => []),
    deleteFaultSpec: vi.fn(),
  },
  rulesApi: { listRules: vi.fn(async () => RULES) },
}));

function renderFaults(path = "/") {
  return renderWithRouter(<FaultsPage />, path);
}

const rowOf = (id: string) => document.querySelector(`tr[data-row-id="${id}"]`) as HTMLElement;

const order = () =>
  Array.from(document.querySelectorAll("tbody tr[data-row-id]")).map((r) =>
    r.getAttribute("data-row-id"),
  );

describe("Faults list", () => {
  it("says how many rules use each spec, with the verb agreeing", async () => {
    renderFaults();

    expect(await screen.findByText("1 rule uses this")).toBeTruthy();
    expect(screen.getByText("3 rules use this")).toBeTruthy();
    expect(within(rowOf("spec-none")).getByText("No rules use this")).toBeTruthy();
    expect(screen.queryByText("1 rule use this")).toBeNull();
    expect(screen.queryByText("unused")).toBeNull();
  });

  it("reopens the spec named in the URL and closes back to its row", async () => {
    const user = userEvent.setup();
    const { router } = renderFaults("/?selected=spec-once");
    const panel = await screen.findByRole("region", { name: "Details" });
    expect(await within(panel).findByRole("heading", { level: 2, name: "spec-once" })).toBeTruthy();
    await user.click(within(panel).getByRole("button", { name: "Close panel" }));
    await waitFor(() => expect(screen.queryByRole("region", { name: "Details" })).toBeNull());
    expect(router.state.location.search).not.toHaveProperty("selected");
    expect(document.activeElement).toBe(rowOf("spec-once"));
    expect(document.title).toBe("Faults · Manteion");
  });

  it("opens with Enter, closes with Escape and returns focus to the row", async () => {
    const user = userEvent.setup();
    const { router } = renderFaults();
    await screen.findByText("1 rule uses this");
    rowOf("spec-thrice").focus();
    await user.keyboard("{Enter}");
    expect(router.state.location.search).toMatchObject({ selected: "spec-thrice" });
    await screen.findByRole("region", { name: "Details" });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("region", { name: "Details" })).toBeNull());
    expect(document.activeElement).toBe(rowOf("spec-thrice"));
  });

  it("opens a draft for New fault", async () => {
    const user = userEvent.setup();
    const { router } = renderFaults();
    await screen.findByText("1 rule uses this");
    await user.click(screen.getByRole("button", { name: "New fault" }));
    expect(router.state.location.search).toMatchObject({ selected: "new" });
    const panel = screen.getByRole("region", { name: "Details" });
    expect(within(panel).getByRole("heading", { level: 2, name: "New fault" })).toBeTruthy();
  });

  it("sorts by name by default, then descending, in the URL", async () => {
    const user = userEvent.setup();
    const { router } = renderFaults();
    await screen.findByText("1 rule uses this");
    const th = screen.getByRole("columnheader", { name: "Name" });
    expect(th.getAttribute("aria-sort")).toBe("ascending");
    expect(order()).toEqual(["net-blackhole", "net-rst", "spec-none", "spec-once", "spec-thrice"]);
    await user.click(within(th).getByRole("button", { name: "Name" }));
    expect(th.getAttribute("aria-sort")).toBe("descending");
    expect(order()[0]).toBe("spec-thrice");
    expect(router.state.location.search).toMatchObject({ sort: "name", dir: "desc" });
    await user.click(within(th).getByRole("button", { name: "Name" }));
    expect(th.getAttribute("aria-sort")).toBe("ascending");
    expect(router.state.location.search).not.toHaveProperty("sort");
  });

  it("filters by type with chips kept in the URL and counted", async () => {
    const user = userEvent.setup();
    const { router } = renderFaults();
    await screen.findByText("1 rule uses this");
    expect(screen.getByText("5 faults")).toBeTruthy();
    const network = screen.getByRole("button", { name: /^Network/ });
    expect(network.getAttribute("aria-pressed")).toBe("false");
    expect(network.textContent).toContain("2");
    await user.click(network);
    await waitFor(() => expect(order()).toEqual(["net-blackhole", "net-rst"]));
    expect(screen.getByRole("button", { name: /^Network/ }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(router.state.location.search).toMatchObject({ type: "network" });
    expect(screen.getByText("2 of 5 faults")).toBeTruthy();
  });

  it("names the filters when nothing matches and clears them", async () => {
    const user = userEvent.setup();
    const { router } = renderFaults("/?type=network");
    await screen.findByText("2 of 5 faults");
    await user.type(screen.getByPlaceholderText("Search faults…"), "zzz");
    expect(screen.getByText("No faults match “zzz” in Network.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(order()).toHaveLength(5));
    expect(router.state.location.search).not.toHaveProperty("type");
    expect((screen.getByPlaceholderText("Search faults…") as HTMLInputElement).value).toBe("");
  });

  it("shows skeleton rows while loading, never a bare Loading…", async () => {
    vi.mocked(faultsApi.listFaultSpecs).mockImplementationOnce(() => new Promise(() => {}));
    renderFaults();
    const header = await screen.findByRole("columnheader", { name: "Name" });
    expect(screen.queryByText(/Loading/)).toBeNull();
    const table = header.closest("table") as HTMLElement;
    expect(table.parentElement?.getAttribute("aria-busy")).toBe("true");
  });

  it("shows only the name and type below 900px", async () => {
    renderFaults();
    await screen.findByText("1 rule uses this");
    for (const name of ["Params", "Used by"]) {
      expect(screen.getByRole("columnheader", { name }).className).toContain("max-nav:hidden");
    }
    expect(screen.getByRole("columnheader", { name: "Type" }).className).not.toContain(
      "max-nav:hidden",
    );
  });

  it("restores type, sort and selected from the URL; ignores unknown values", async () => {
    renderFaults("/?type=network,bogus&sort=name&dir=desc&selected=net-rst");
    await screen.findByText("2 of 5 faults");
    expect(order()).toEqual(["net-rst", "net-blackhole"]);
    expect(await screen.findByRole("region", { name: "Details" })).toBeTruthy();
    expect(validateFaultsSearch({ type: "bogus,resource,inline,inline", sort: "x" })).toEqual({
      type: "inline,resource",
    });
    expect(validateFaultsSearch({ sort: "name", dir: "sideways" })).toEqual({
      sort: "name",
      dir: "asc",
    });
  });

  it("says it couldn't load faults when the list fails, never an empty list", async () => {
    vi.mocked(faultsApi.listFaultSpecs).mockRejectedValueOnce(new Error("network down"));
    renderFaults();
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't load faults")).toBeTruthy();
    expect(screen.queryByText("No faults yet.")).toBeNull();
    expect(screen.queryByText(/Loading/)).toBeNull();
  });
});
