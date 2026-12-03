import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  Dialog as DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

function Harness({ size }: { size?: "sm" | "md" | "lg" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>New dataset</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size={size}
        title="New dataset"
        description="Creates an empty dataset shell."
        footer={<Button>Create dataset</Button>}
      >
        <Input aria-label="Name" />
      </Dialog>
    </>
  );
}

describe("Dialog", () => {
  it("is labelled by its title and described by its description", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "New dataset" }));
    expect(
      screen.getByRole("dialog", {
        name: "New dataset",
        description: "Creates an empty dataset shell.",
      }),
    ).toBeTruthy();
  });

  it("starts focus on the first field and keeps the close button last in the DOM", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "New dataset" }));
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Name" }));
    const dialog = screen.getByRole("dialog");
    const buttons = dialog.querySelectorAll("button");
    expect(buttons[buttons.length - 1]?.getAttribute("aria-label")).toBe("Close");
  });

  it("closes on Escape and returns focus to the opener", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "New dataset" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it.each([
    ["sm", "max-w-[400px]"],
    ["md", "max-w-[480px]"],
    ["lg", "max-w-[640px]"],
  ] as const)("size %s is %s wide at most", async (size, cls) => {
    const user = userEvent.setup();
    render(<Harness size={size} />);
    await user.click(screen.getByRole("button", { name: "New dataset" }));
    expect(screen.getByRole("dialog").className).toContain(cls);
  });

  it("sits on the popover surface at the dialog layer", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "New dataset" }));
    const cls = screen.getByRole("dialog").className;
    expect(cls).toContain("z-dialog");
    expect(cls).toContain("bg-popover");
    expect(cls).toContain("rounded-xl");
  });
});

describe("Dialog focus return with an autofocused field", () => {
  function Compound() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>New dataset</Button>
        <DialogRoot open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New dataset</DialogTitle>
              <DialogDescription>Creates an empty dataset shell.</DialogDescription>
            </DialogHeader>
            {/* biome-ignore lint/a11y/noAutofocus: the case under test */}
            <Input aria-label="Name" autoFocus />
          </DialogContent>
        </DialogRoot>
      </>
    );
  }

  it("returns focus to the opener even when a field took focus on mount", async () => {
    const user = userEvent.setup();
    render(<Compound />);
    const opener = screen.getByRole("button", { name: "New dataset" });
    await user.click(opener);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Name" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });
});
