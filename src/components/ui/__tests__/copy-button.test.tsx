import { CopyButton } from "@/components/ui/copy-button";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("CopyButton", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("puts the value on the clipboard and announces it", async () => {
    const user = userEvent.setup();
    render(<CopyButton value="exp-4f2a1c9e" label="Copy run id" />);
    const button = screen.getByRole("button", { name: "Copy run id" });
    await user.click(button);
    expect(await navigator.clipboard.readText()).toBe("exp-4f2a1c9e");
    expect(screen.getByRole("status").textContent).toBe("Copied");
    expect(button.getAttribute("aria-label")).toBe("Copied");
    expect(button.querySelector("svg")?.getAttribute("class")).toContain("lucide-check");
    expect(document.activeElement).toBe(button);
  });

  it("returns to idle after 1600 ms", async () => {
    // setup() installs the clipboard stub; the click goes through fireEvent
    // because user-event's own delays wait on the faked timers.
    userEvent.setup();
    vi.useFakeTimers();
    render(<CopyButton value="x" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await act(async () => {});
    expect(screen.getByRole("button", { name: "Copied" })).not.toBeNull();
    act(() => vi.advanceTimersByTime(1599));
    expect(screen.getByRole("button", { name: "Copied" })).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("button", { name: "Copy" })).not.toBeNull();
  });

  it("says so when the clipboard refuses", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    render(<CopyButton value="x" />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    const button = screen.getByRole("button", { name: "Copy failed" });
    expect(button.querySelector("svg")?.getAttribute("class")).toContain("lucide-circle-x");
    expect(screen.getByRole("status").textContent).toBe("Copy failed");
  });

  it("can show its label", async () => {
    const user = userEvent.setup();
    render(<CopyButton value="x" label="Copy command" showLabel />);
    await user.click(screen.getByRole("button", { name: "Copy command" }));
    expect(screen.getByRole("button", { name: "Copied" })).not.toBeNull();
  });
});
