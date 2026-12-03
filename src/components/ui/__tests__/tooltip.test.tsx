import { Tooltip } from "@/components/ui/tooltip";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

describe("Tooltip", () => {
  it("opens at once on keyboard focus and closes on Escape, keeping focus", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Open in Grafana">
        <button type="button">Grafana</button>
      </Tooltip>,
    );
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Grafana" });
    expect(document.activeElement).toBe(trigger);
    expect(screen.getByRole("tooltip").textContent).toContain("Open in Grafana");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("describes the trigger when its words add to the trigger's name", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Runs every phase in order">
        <button type="button">Start</button>
      </Tooltip>,
    );
    await user.tab();
    const tooltip = screen.getByRole("tooltip");
    const trigger = screen.getByRole("button", { name: "Start" });
    expect(trigger.getAttribute("aria-describedby")).toContain(tooltip.id);
  });

  it("adds no description when it repeats the trigger's aria-label", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Close panel">
        <button type="button" aria-label="Close panel">
          x
        </button>
      </Tooltip>,
    );
    await user.tab();
    expect(screen.getByRole("tooltip")).toBeTruthy();
    const trigger = screen.getByRole("button", { name: "Close panel" });
    expect(trigger.getAttribute("aria-describedby")).toBeNull();
  });

  it("shows a shortcut as a key cap", () => {
    render(
      <Tooltip content="Collapse sidebar" shortcut="[">
        <button type="button">Collapse</button>
      </Tooltip>,
    );
    act(() => screen.getByRole("button").focus());
    const kbd = screen.getByRole("tooltip").querySelector("kbd");
    expect(kbd?.textContent).toBe("[");
  });
});
