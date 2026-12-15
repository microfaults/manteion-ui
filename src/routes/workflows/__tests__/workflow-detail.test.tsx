import { ApiError } from "@/lib/api/client";
import { mockWorkflows } from "@/lib/api/mock-fixtures";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    workflowsApi: { ...actual.workflowsApi, getWorkflow: vi.fn(), deleteWorkflow: vi.fn() },
  };
});
import { workflowsApi } from "@/lib/api";
import { Route } from "../$workflowId";

const WORKFLOW = mockWorkflows[0] as NonNullable<(typeof mockWorkflows)[number]>;

async function renderPage() {
  vi.spyOn(Route, "useParams").mockReturnValue({ workflowId: WORKFLOW.id } as never);
  const Page = Route.options.component as React.ComponentType;
  renderWithRouter(<Page />);
  return screen.findByRole("button", { name: "Delete" });
}

describe("Workflow detail delete", () => {
  beforeEach(() => {
    vi.mocked(workflowsApi.getWorkflow).mockResolvedValue(WORKFLOW);
    vi.mocked(workflowsApi.deleteWorkflow).mockResolvedValue(undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.mocked(workflowsApi.deleteWorkflow).mockClear();
  });

  it("asks in a dialog instead of window.confirm, then deletes", async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, "confirm");
    const deleteButton = await renderPage();
    // The id is the page's one h1; the workflow's name is a level below.
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([
      WORKFLOW.id,
    ]);
    expect(document.title).toBe(`${WORKFLOW.id} · Manteion`);
    await user.click(deleteButton);

    const dialog = screen.getByRole("alertdialog", { name: `Delete workflow "${WORKFLOW.id}"?` });
    expect(dialog.textContent).toContain("This cannot be undone.");
    expect(workflowsApi.deleteWorkflow).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Delete workflow" }));
    expect(workflowsApi.deleteWorkflow).toHaveBeenCalledWith(WORKFLOW.id);
    expect(confirm).not.toHaveBeenCalled();
  });

  it("keeps the dialog open and shows why when the delete fails", async () => {
    vi.mocked(workflowsApi.deleteWorkflow).mockRejectedValue(
      new ApiError(409, "/api/v1/workflows/x", { error: "in use by a planned experiment" }),
    );
    const user = userEvent.setup();
    await user.click(await renderPage());
    await user.click(screen.getByRole("button", { name: "Delete workflow" }));

    const dialog = screen.getByRole("alertdialog");
    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "manteion answered 409: in use by a planned experiment",
    );
    expect(
      (within(dialog).getByRole("button", { name: "Delete workflow" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(within(screen.getByRole("alertdialog")).queryByRole("alert")).toBeNull();
  });

  it("does not delete when the dialog is cancelled", async () => {
    const user = userEvent.setup();
    await user.click(await renderPage());
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(workflowsApi.deleteWorkflow).not.toHaveBeenCalled();
  });
});

describe("Workflow detail inspector", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows the wait policy read-only", async () => {
    const withParallel = mockWorkflows.find((w) => JSON.stringify(w.root).includes('"parallel"'));
    if (!withParallel) throw new Error("fixture has no parallel node");
    vi.mocked(workflowsApi.getWorkflow).mockResolvedValue(withParallel);
    vi.spyOn(Route, "useParams").mockReturnValue({ workflowId: withParallel.id } as never);
    const Page = Route.options.component as React.ComponentType;
    const user = userEvent.setup();
    renderWithRouter(<Page />);
    const node = (await screen.findAllByRole("button")).find((b) =>
      /parallel/i.test(b.textContent ?? ""),
    );
    if (!node) throw new Error("no parallel node in the tree");
    await user.click(node);
    const label = await screen.findByText("Wait policy");
    expect(screen.queryByRole("combobox", { name: "Wait policy" })).toBeNull();
    expect(label.parentElement?.textContent).toContain("all");
  });
});
