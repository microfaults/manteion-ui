import { DetailPanel, ListDetail, type ListDetailMode } from "@/components/layout/list-detail";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { mockViewport } from "@/test-utils/viewport";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

const ROWS = ["alpha", "beta", "gamma"];

function Harness({
  mode,
  initial = null,
}: {
  mode?: ListDetailMode | "auto";
  initial?: string | null;
}) {
  const [open, setOpen] = useState<string | null>(initial);
  const [pick, setPick] = useState("one");
  return (
    <ListDetail
      mode={mode}
      open={open !== null}
      activeId={open}
      onClose={() => setOpen(null)}
      list={
        <ul data-testid="list">
          {ROWS.map((r) => (
            <li key={r}>
              <button type="button" data-row-id={r} onClick={() => setOpen(r)}>
                {r}
              </button>
            </li>
          ))}
        </ul>
      }
      panel={
        <DetailPanel title={open} back="Rules" onClose={() => setOpen(null)}>
          <Input aria-label="Name" defaultValue={open ?? ""} />
          <Select aria-label="Kind" value={pick} onValueChange={setPick} options={["one", "two"]} />
        </DetailPanel>
      }
    />
  );
}

let restore: (() => void) | null = null;
afterEach(() => {
  restore?.();
  restore = null;
});

describe("ListDetail", () => {
  it("puts the panel beside the list in split mode", async () => {
    const user = userEvent.setup();
    render(<Harness mode="split" />);
    await user.click(screen.getByText("beta"));
    const region = screen.getByRole("region", { name: "Details" });
    expect(region.textContent).toContain("beta");
    expect(screen.getByTestId("list").closest("[aria-hidden]")).toBeNull();
  });

  it("moves focus into the panel and back to the row on close", async () => {
    const user = userEvent.setup();
    render(<Harness mode="split" />);
    const row = screen.getByText("beta");
    row.focus();
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "Details" }));
    await user.click(screen.getByRole("button", { name: "Close panel" }));
    expect(screen.queryByRole("region", { name: "Details" })).toBeNull();
    expect(document.activeElement).toBe(row);
  });

  it.each<ListDetailMode>(["split", "overlay", "full"])(
    "closes on Escape in %s mode",
    async (mode) => {
      const user = userEvent.setup();
      render(<Harness mode={mode} />);
      await user.click(screen.getByText("gamma"));
      expect(screen.getByRole("heading", { name: "gamma" })).toBeTruthy();
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("heading", { name: "gamma" })).toBeNull();
    },
  );

  it("lets an open Select list take the first Escape", async () => {
    const user = userEvent.setup();
    render(<Harness mode="split" />);
    await user.click(screen.getByText("alpha"));
    await user.click(screen.getByRole("combobox", { name: "Kind" }));
    expect(await screen.findByRole("listbox")).toBeTruthy();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(screen.getByRole("region", { name: "Details" })).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("region", { name: "Details" })).toBeNull();
  });

  it("slides over the list in overlay mode and keeps the list usable", async () => {
    const user = userEvent.setup();
    render(<Harness mode="overlay" />);
    await user.click(screen.getByText("alpha"));
    const dialog = screen.getByRole("dialog", { name: "Details" });
    expect(dialog.getAttribute("aria-modal")).toBeNull();
    expect(screen.getByTestId("list").closest("[aria-hidden=true]")).toBeNull();
    await user.click(screen.getByText("beta"));
    expect(screen.getByRole("dialog", { name: "Details" }).textContent).toContain("beta");
  });

  it("fills the area and hides the list in full mode, with a back button", async () => {
    const user = userEvent.setup();
    render(<Harness mode="full" />);
    const row = screen.getByText("beta");
    row.focus();
    await user.keyboard("{Enter}");
    const dialog = screen.getByRole("dialog", { name: "Details" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(screen.getByTestId("list").closest("[aria-hidden=true]")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Close panel" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Back to Rules" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(row);
  });

  it("returns focus to the row by id after a reload with the item open", async () => {
    const user = userEvent.setup();
    render(<Harness mode="split" initial="gamma" />);
    // Nothing had focus, so the panel did not take it.
    expect(document.activeElement).toBe(document.body);
    await user.click(screen.getByRole("button", { name: "Close panel" }));
    expect(document.activeElement).toBe(screen.getByText("gamma"));
  });

  it.each([
    [1440, "region", null],
    [1000, "dialog", null],
    [390, "dialog", "true"],
  ] as const)("follows the viewport at %ipx", async (width, role, modal) => {
    restore = mockViewport(width);
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByText("alpha"));
    const panel = screen.getByRole(role, { name: "Details" });
    expect(panel.getAttribute("aria-modal")).toBe(modal);
  });

  it("keeps the list mounted, and the list and panel each scroll", async () => {
    const user = userEvent.setup();
    render(<Harness mode="split" />);
    const list = screen.getByTestId("list");
    await user.click(screen.getByText("alpha"));
    const slot = list.parentElement as HTMLElement;
    expect(slot.className).toContain("overflow-auto");
    expect(slot.className).toContain("min-h-0");
    const body = document.querySelector("[data-slot=panel-body]") as HTMLElement;
    expect(body.className).toContain("overflow-auto");
    expect(body.className).toContain("min-h-0");
    await user.keyboard("{Escape}");
    expect(screen.getByTestId("list")).toBe(list);
  });
});
