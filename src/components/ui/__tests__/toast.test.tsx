import { Toaster, clearToasts, toast } from "@/components/ui/toast";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("Toast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    act(() => clearToasts());
    vi.useRealTimers();
  });

  it("closes a success toast after 5 seconds", () => {
    render(<Toaster />);
    act(() => {
      toast({ kind: "success", title: "Rule saved" });
    });
    expect(screen.getByRole("status").textContent).toContain("Rule saved");
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.queryByText("Rule saved")).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Rule saved")).toBeNull();
  });

  it("keeps a toast while it is hovered, then resumes", () => {
    render(<Toaster />);
    act(() => {
      toast({ kind: "info", title: "Run started" });
    });
    const item = screen.getByRole("status");
    fireEvent.mouseEnter(item);
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.queryByText("Run started")).not.toBeNull();
    fireEvent.mouseLeave(item);
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText("Run started")).toBeNull();
  });

  it("keeps an error until dismissed, as an alert", () => {
    render(<Toaster />);
    act(() => {
      toast({ kind: "error", title: "Import failed", message: "Bad JSON" });
    });
    act(() => vi.advanceTimersByTime(60_000));
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Import failed");
    expect(alert.textContent).toContain("Bad JSON");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows at most three, newest first", () => {
    render(<Toaster />);
    act(() => {
      for (const n of [1, 2, 3, 4]) toast({ kind: "error", title: `Toast ${n}` });
    });
    const titles = screen.getAllByRole("alert").map((el) => el.textContent);
    expect(titles).toHaveLength(3);
    expect(titles[0]).toContain("Toast 4");
    expect(titles[1]).toContain("Toast 3");
    expect(titles[2]).toContain("Toast 2");
  });

  it("closes on Dismiss without taking focus", () => {
    render(
      <>
        <button type="button">Page</button>
        <Toaster />
      </>,
    );
    screen.getByRole("button", { name: "Page" }).focus();
    act(() => {
      toast({ kind: "error", title: "Import failed" });
    });
    expect(document.activeElement?.textContent).toBe("Page");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("Import failed")).toBeNull();
  });
});
