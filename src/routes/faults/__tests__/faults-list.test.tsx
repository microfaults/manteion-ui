import { renderWithRouter } from "@/test-utils/render-with-router";
import type { FaultSpec, Rule } from "@/types/api";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type React from "react";
import { describe, expect, it, vi } from "vitest";

const SPECS: FaultSpec[] = ["spec-once", "spec-thrice", "spec-none"].map((id) => ({
  id,
  name: id,
  category: "inline",
  fault_type: "latency",
  params: { delay: "50ms" },
  created_at: "2026-08-25T00:00:00Z",
}));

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

// The page reads its selection through the real router; only the file
// route factory is stubbed, so the module loads outside the route tree.
vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    createFileRoute: () => (options: { component: React.ComponentType }) => ({ options }),
  };
});

async function renderFaults(path = "/") {
  const { Route } = await import("@/routes/faults/index");
  const Page = (Route as unknown as { options: { component: React.ComponentType } }).options
    .component;
  return renderWithRouter(<Page />, path);
}

const rowOf = (name: string) =>
  screen.getByText(name, { selector: "p" }).closest("tr") as HTMLElement;

describe("Faults list", () => {
  it("says how many rules use each spec, with the verb agreeing", async () => {
    await renderFaults();

    expect(await screen.findByText("1 rule uses this")).toBeTruthy();
    expect(screen.getByText("3 rules use this")).toBeTruthy();
    expect(screen.getByText("No rules use this")).toBeTruthy();
    expect(screen.queryByText("1 rule use this")).toBeNull();
    expect(screen.queryByText("unused")).toBeNull();
  });

  it("reopens the spec named in the URL and closes back to its row", async () => {
    const user = userEvent.setup();
    const { router } = await renderFaults("/?selected=spec-once");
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
    const { router } = await renderFaults();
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
    const { router } = await renderFaults();
    await screen.findByText("1 rule uses this");
    await user.click(screen.getByRole("button", { name: "New fault" }));
    expect(router.state.location.search).toMatchObject({ selected: "new" });
    const panel = screen.getByRole("region", { name: "Details" });
    expect(within(panel).getByRole("heading", { level: 2, name: "New fault" })).toBeTruthy();
  });
});
