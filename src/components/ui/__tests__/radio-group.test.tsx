import { RadioGroup } from "@/components/ui/radio-group";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

const MODES = ["passthrough", "replay", "replay_with_delay"];

// Radix moves focus in a timeout after keydown and selects on focus only while
// an arrow key is held, as in a browser; hold the key across that tick.
async function press(user: ReturnType<typeof userEvent.setup>, key: string) {
  await user.keyboard(`{${key}>}`);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await user.keyboard(`{/${key}}`);
}

describe("RadioGroup", () => {
  it("names the group from label", () => {
    render(<RadioGroup label="Cache-box mode" options={MODES} defaultValue="replay" />);
    expect(screen.getByRole("radiogroup", { name: "Cache-box mode" })).toBeTruthy();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("enters at the selected option on Tab", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">before</button>
        <RadioGroup label="Mode" options={MODES} defaultValue="replay" />
      </>,
    );
    screen.getByRole("button", { name: "before" }).focus();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "replay" }));
  });

  it("moves and selects with arrow keys, wrapping and skipping disabled options", async () => {
    const user = userEvent.setup();
    render(
      <RadioGroup
        label="Point"
        defaultValue="a"
        options={[
          { value: "a", label: "Alpha" },
          { value: "b", label: "Bravo", disabled: true },
          { value: "c", label: "Charlie" },
        ]}
      />,
    );
    const alpha = screen.getByRole("radio", { name: "Alpha" });
    const charlie = screen.getByRole("radio", { name: "Charlie" });
    alpha.focus();

    await press(user, "ArrowDown");
    expect(document.activeElement).toBe(charlie);
    expect(charlie.getAttribute("aria-checked")).toBe("true");
    expect(alpha.getAttribute("aria-checked")).toBe("false");

    await press(user, "ArrowDown");
    expect(document.activeElement).toBe(alpha);
    expect(alpha.getAttribute("aria-checked")).toBe("true");

    await press(user, "ArrowUp");
    expect(document.activeElement).toBe(charlie);
    expect(charlie.getAttribute("aria-checked")).toBe("true");

    await press(user, "ArrowRight");
    expect(document.activeElement).toBe(alpha);
    expect(alpha.getAttribute("aria-checked")).toBe("true");
  });

  it("renders card tiles that select on click and carry descriptions", async () => {
    const user = userEvent.setup();
    render(
      <RadioGroup
        label="Mode"
        variant="card"
        defaultValue="passthrough"
        options={[
          {
            value: "passthrough",
            label: "passthrough",
            description: "Forward every call",
            mono: true,
          },
          { value: "replay", label: "replay", hint: "Serve recorded responses", mono: true },
        ]}
      />,
    );
    const replay = screen.getByRole("radio", { name: "replay" });
    expect(screen.getByRole("radio", { description: "Serve recorded responses" })).toBe(replay);
    const tile = replay.closest("label");
    expect(tile?.className).toContain("border-border-strong");
    expect(tile?.className).toContain("has-[[data-state=checked]]:bg-primary-muted");
    expect(screen.getByText("replay").className).toContain("font-mono");

    await user.click(screen.getByText("Serve recorded responses"));
    expect(replay.getAttribute("aria-checked")).toBe("true");
  });

  it("gives items unique ids across groups with the same options", () => {
    render(
      <>
        <RadioGroup label="A" options={MODES} />
        <RadioGroup label="B" options={MODES} />
      </>,
    );
    const ids = screen.getAllByRole("radio").map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("lays out horizontally in a wrapping row", () => {
    render(<RadioGroup label="H" orientation="horizontal" options={MODES} />);
    const group = screen.getByRole("radiogroup");
    expect(group.className).toContain("flex flex-wrap gap-x-4 gap-y-2");
  });
});
