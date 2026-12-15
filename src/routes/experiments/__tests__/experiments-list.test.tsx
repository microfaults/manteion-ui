import { renderWithRouter } from "@/test-utils/render-with-router";
import type { Experiment } from "@/types/api";
import { screen } from "@testing-library/react";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    experimentsApi: { ...actual.experimentsApi, listExperiments: vi.fn() },
    workflowsApi: { ...actual.workflowsApi, listWorkflows: vi.fn() },
  };
});
import { experimentsApi, workflowsApi } from "@/lib/api";
import { Route } from "../index";

const WF_ID = "wf-01a0264c-c09b-705b-8a4e-7075c638ce5e";
const EXPERIMENT: Experiment = {
  id: "exp-1",
  name: "ui-e2e-2026-09-12-rec",
  status: "completed",
  targeted_services: [],
  created_at: "2026-09-12T19:41:00Z",
  phases: [
    {
      id: "ph-1",
      name: "baseline",
      status: "completed",
      workflows: [{ workflow_id: WF_ID }],
      frozen_services: [],
      rule_ids: [],
    },
  ],
};

describe("Experiments list", () => {
  beforeEach(() => {
    vi.mocked(experimentsApi.listExperiments).mockResolvedValue([EXPERIMENT]);
    vi.mocked(workflowsApi.listWorkflows).mockResolvedValue([
      {
        id: WF_ID,
        name: "browse-nodeport",
        version: "v2",
        targets: [],
        estRpsPerVu: 2,
        updatedAt: "2026-09-01T00:00:00Z",
        requestNodeCount: 4,
      },
    ]);
  });

  it("names workflows instead of printing their ids (real ids are UUIDs)", async () => {
    const Page = Route.options.component as React.ComponentType;
    renderWithRouter(<Page />);
    expect((await screen.findAllByText("browse-nodeport")).length).toBeGreaterThan(0);
    expect(screen.queryByText(new RegExp(WF_ID))).toBeNull();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([
      "Experiments",
    ]);
    expect(document.title).toBe("Experiments · Manteion");
  });

  it("makes each phase pill a link to its phase, named by the pill", async () => {
    const Page = Route.options.component as React.ComponentType;
    renderWithRouter(<Page />);
    const link = await screen.findByRole("link", { name: "baseline, completed" });
    expect(link.getAttribute("href")).toBe("/phases/ph-1");
  });

  it("keeps the experiment and its status below 900px; the rest are hidden", async () => {
    const Page = Route.options.component as React.ComponentType;
    renderWithRouter(<Page />);
    await screen.findByRole("link", { name: "baseline, completed" });
    const heads = screen.getAllByRole("columnheader");
    const shown = heads.filter((h) => !h.className.includes("max-nav:hidden"));
    expect(shown.map((h) => h.textContent)).toEqual(["Experiment", "Status"]);
    const row = screen.getByRole("link", { name: "baseline, completed" }).closest("tr");
    const cells = [...(row?.querySelectorAll("td") ?? [])];
    expect(cells.filter((c) => c.className.includes("max-nav:hidden"))).toHaveLength(5);
  });

  it("shows skeleton rows while experiments load, never a bare Loading…", async () => {
    vi.mocked(experimentsApi.listExperiments).mockImplementation(() => new Promise(() => {}));
    const Page = Route.options.component as React.ComponentType;
    renderWithRouter(<Page />);
    const header = await screen.findByRole("columnheader", { name: "Experiment" });
    const rows = (header.closest("table") as HTMLElement).querySelectorAll(
      "tbody tr[aria-hidden=true]",
    );
    expect(rows.length).toBe(3);
    expect(screen.queryByText(/Loading/)).toBeNull();
  });
});
