import { FaultEditor } from "@/components/fault-editor";
import { ApiError } from "@/lib/api/client";
import type { FaultSpec } from "@/types/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  faultsApi: {
    getFaultCatalog: vi.fn(),
    getFaultSpec: vi.fn(),
    createFaultSpec: vi.fn(),
    updateFaultSpec: vi.fn(),
    deleteFaultSpec: vi.fn(),
  },
  rulesApi: {
    listRules: vi.fn(),
  },
}));
import { faultsApi, rulesApi } from "@/lib/api";

const SPEC: FaultSpec = {
  id: "spec-latency-250ms",
  name: "latency-250ms",
  category: "inline",
  fault_type: "latency",
  params: {},
  created_at: "2026-01-01T00:00:00Z",
};

function renderEditor() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onDeleted = vi.fn();
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  const onClose = vi.fn();
  render(
    <FaultEditor faultId={SPEC.id} onSaved={vi.fn()} onDeleted={onDeleted} onClose={onClose} />,
    { wrapper },
  );
  return { onDeleted, onClose };
}

describe("FaultEditor delete", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(faultsApi.getFaultCatalog).mockResolvedValue([]);
    vi.mocked(faultsApi.getFaultSpec).mockResolvedValue(SPEC);
    vi.mocked(faultsApi.deleteFaultSpec).mockResolvedValue(undefined);
    vi.mocked(rulesApi.listRules).mockResolvedValue([]);
  });

  it("asks in a dialog and deletes only after confirming", async () => {
    const user = userEvent.setup();
    const { onDeleted } = renderEditor();
    await screen.findByDisplayValue("latency-250ms");

    await user.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = screen.getByRole("alertdialog", { name: "Delete this fault spec?" });
    expect(dialog.textContent).toContain("latency-250ms");
    expect(faultsApi.deleteFaultSpec).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Delete fault spec" }));
    expect(faultsApi.deleteFaultSpec).toHaveBeenCalledWith(SPEC.id);
    await vi.waitFor(() => expect(onDeleted).toHaveBeenCalled());
  });

  it("keeps the dialog open and shows why when the delete fails", async () => {
    vi.mocked(faultsApi.deleteFaultSpec).mockRejectedValue(
      new ApiError(409, "/api/v1/fault-specs/x", { error: "spec is used by rule-001" }),
    );
    const user = userEvent.setup();
    const { onDeleted } = renderEditor();
    await screen.findByDisplayValue("latency-250ms");
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Delete fault spec" }));

    const dialog = screen.getByRole("alertdialog", { name: "Delete this fault spec?" });
    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "manteion answered 409: spec is used by rule-001",
    );
    expect(
      (within(dialog).getByRole("button", { name: "Delete fault spec" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);
    expect(onDeleted).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(within(screen.getByRole("alertdialog")).queryByRole("alert")).toBeNull();
  });

  it("does not delete when the dialog is cancelled", async () => {
    const user = userEvent.setup();
    const { onDeleted } = renderEditor();
    await screen.findByDisplayValue("latency-250ms");

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(faultsApi.deleteFaultSpec).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });
});

describe("FaultEditor fault type", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(faultsApi.getFaultCatalog).mockResolvedValue([
      {
        category: "inline",
        fault_type: "latency",
        description: "Adds a fixed delay before the handler runs",
        network_required: false,
        params: [{ name: "delay", type: "duration", required: true, default: "250ms" }],
      },
      {
        category: "inline",
        fault_type: "hang",
        description: "Holds the request until it times out",
        network_required: false,
        params: [{ name: "hang_for", type: "duration", required: true, default: "5s" }],
      },
    ]);
    vi.mocked(faultsApi.getFaultSpec).mockResolvedValue(SPEC);
    vi.mocked(rulesApi.listRules).mockResolvedValue([]);
  });

  it("picks the fault type from the Select, each type with its description", async () => {
    const user = userEvent.setup();
    renderEditor();
    await screen.findByDisplayValue("latency-250ms");
    const type = await screen.findByRole("combobox", { name: "Inline fault" });
    expect(type.textContent).toBe("latency");
    // The chosen type's description is the field's help.
    expect(screen.getByText("Adds a fixed delay before the handler runs")).toBeTruthy();
    expect(screen.getByLabelText(/delay/)).toBeTruthy();

    await user.click(type);
    const hang = screen.getByRole("option", { name: "hang" });
    expect(within(hang).getByText("Holds the request until it times out")).toBeTruthy();
    await user.click(hang);

    expect(screen.getByRole("combobox", { name: "Inline fault" }).textContent).toBe("hang");
    expect(await screen.findByRole("textbox", { name: /hang for/ })).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: /^delay/ })).toBeNull();
  });
});
