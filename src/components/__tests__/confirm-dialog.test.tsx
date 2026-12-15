import { ConfirmDialog } from "@/components/confirm-dialog";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

function Harness({
  pending = false,
  error,
  warning,
  onConfirm,
}: { pending?: boolean; error?: string; warning?: string; onConfirm: () => void }) {
  const [open, setOpen] = useState(true);
  return (
    <ConfirmDialog
      open={open}
      title="Delete this rule?"
      description="This cannot be undone."
      confirmLabel="Delete rule"
      destructive
      pending={pending}
      error={error}
      warning={warning}
      onConfirm={onConfirm}
      onOpenChange={setOpen}
    />
  );
}

describe("ConfirmDialog", () => {
  it("is an alertdialog named by its title and described by its description", () => {
    render(<Harness onConfirm={vi.fn()} />);
    const dialog = screen.getByRole("alertdialog", {
      name: "Delete this rule?",
      description: "This cannot be undone.",
    });
    expect(dialog.getAttribute("role")).toBe("alertdialog");
  });

  it("starts focus on Cancel", () => {
    render(<Harness onConfirm={vi.fn()} />);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));
  });

  it("reads its warning as part of its description", () => {
    render(<Harness warning="3 experiments use this rule." onConfirm={vi.fn()} />);
    const dialog = screen.getByRole("alertdialog", { name: "Delete this rule?" });
    const ids = (dialog.getAttribute("aria-describedby") ?? "").split(" ");
    expect(ids).toHaveLength(2);
    const texts = ids.map((id) => document.getElementById(id)?.textContent);
    expect(texts).toEqual(["This cannot be undone.", "3 experiments use this rule."]);
  });

  it("calls onConfirm only from its confirm button", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    expect(onConfirm).not.toHaveBeenCalled();
    const confirm = screen.getByRole("button", { name: "Delete rule" });
    expect(confirm.tagName).toBe("BUTTON");
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("closes on cancel without confirming", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("closes on Escape without confirming", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("shows an error inside the dialog as an alert, and nothing without one", () => {
    const { unmount } = render(<Harness onConfirm={vi.fn()} />);
    expect(screen.queryByRole("alert")).toBeNull();
    unmount();

    render(<Harness error="manteion answered 409: rule is attached" onConfirm={vi.fn()} />);
    const dialog = screen.getByRole("alertdialog", { name: "Delete this rule?" });
    expect(within(dialog).getByRole("alert").textContent).toBe(
      "manteion answered 409: rule is attached",
    );
    const confirm = screen.getByRole("button", { name: "Delete rule" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(false);
  });

  it("shows the confirm button busy while pending: focusable, clicks ignored", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness pending onConfirm={onConfirm} />);
    const confirm = screen.getByRole("button", { name: "Delete rule" }) as HTMLButtonElement;
    expect(confirm.getAttribute("aria-busy")).toBe("true");
    expect(confirm.getAttribute("aria-disabled")).toBe("true");
    expect(confirm.disabled).toBe(false);
    await user.click(confirm);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
