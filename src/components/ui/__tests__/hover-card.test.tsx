import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

function Card() {
  return (
    <div data-testid="host">
      <HoverCard>
        <HoverCardTrigger asChild>
          <a href="/phases/ph-1">phase</a>
        </HoverCardTrigger>
        <HoverCardContent>Phase facts</HoverCardContent>
      </HoverCard>
      <button type="button">elsewhere</button>
    </div>
  );
}

describe("HoverCard", () => {
  it("opens at once on keyboard focus, with no hover delay", () => {
    render(<Card />);
    act(() => screen.getByRole("link", { name: "phase" }).focus());
    // Synchronous: no timers had to run.
    expect(screen.getByText("Phase facts")).toBeTruthy();
  });

  it("renders its content in a portal under the body, outside the host", () => {
    render(<Card />);
    act(() => screen.getByRole("link", { name: "phase" }).focus());
    const content = screen.getByText("Phase facts");
    expect(screen.getByTestId("host").contains(content)).toBe(false);
    expect(document.body.contains(content)).toBe(true);
    expect(content.className).toContain("z-popover");
  });

  it("closes on Escape and keeps focus on the trigger", async () => {
    render(<Card />);
    const trigger = screen.getByRole("link", { name: "phase" });
    act(() => trigger.focus());
    fireEvent.keyDown(trigger, { key: "Escape" });
    await waitFor(() => expect(screen.queryByText("Phase facts")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    // And it stays closed past the hover open delay (400ms): no delayed
    // open from the focus is still pending.
    await act(() => new Promise((r) => setTimeout(r, 500)));
    expect(screen.queryByText("Phase facts")).toBeNull();
  });

  it("closes when focus leaves the trigger", async () => {
    render(<Card />);
    act(() => screen.getByRole("link", { name: "phase" }).focus());
    expect(screen.getByText("Phase facts")).toBeTruthy();
    act(() => screen.getByRole("button", { name: "elsewhere" }).focus());
    await waitFor(() => expect(screen.queryByText("Phase facts")).toBeNull());
  });
});
