import { Field } from "@/components/ui/field";
import { Select, type SelectOption } from "@/components/ui/select";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

const MODES: SelectOption[] = [
  { value: "passthrough", label: "passthrough", description: "Calls the real service" },
  { value: "replay", label: "replay", description: "Answers from recorded entries" },
  { value: "replay_with_delay", label: "replay_with_delay", disabled: true },
];

function Controlled({
  initial = "",
  options = MODES as (string | SelectOption)[],
  onValueChange,
  onChange,
  placeholder,
}: {
  initial?: string;
  options?: (string | SelectOption)[];
  onValueChange?: (v: string) => void;
  onChange?: (e: { target: { value: string } }) => void;
  placeholder?: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <button type="button">before</button>
      <label htmlFor="mode">Mode</label>
      <Select
        id="mode"
        value={value}
        options={options}
        placeholder={placeholder}
        onValueChange={(v) => {
          setValue(v);
          onValueChange?.(v);
        }}
        onChange={onChange}
      />
      <button type="button">after</button>
    </>
  );
}

const trigger = () => screen.getByRole("combobox", { name: "Mode" });

describe("Select", () => {
  it("is named by its label for and shows the chosen option's label", () => {
    render(<Controlled initial="replay" />);
    expect(screen.getByLabelText("Mode")).toBe(trigger());
    expect(trigger().textContent).toBe("replay");
  });

  it("shows the placeholder when the value is empty", () => {
    render(<Controlled placeholder="Choose a mode" />);
    expect(trigger().textContent).toBe("Choose a mode");
    expect(trigger().hasAttribute("data-placeholder")).toBe(true);
  });

  it.each(["{Enter}", " ", "{ArrowDown}"])("opens from the keyboard with %s", async (key) => {
    const user = userEvent.setup();
    render(<Controlled initial="replay" />);
    const el = trigger();
    act(() => el.focus());
    await user.keyboard(key);
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(el.getAttribute("aria-expanded")).toBe("true");
  });

  it("marks only the chosen option selected, with a check", async () => {
    const user = userEvent.setup();
    render(<Controlled initial="replay" />);
    await user.click(trigger());
    const chosen = screen.getByRole("option", { name: "replay" });
    expect(chosen.getAttribute("aria-selected")).toBe("true");
    expect(chosen.querySelector(".lucide-check")).not.toBeNull();
    const other = screen.getByRole("option", { name: "passthrough" });
    expect(other.getAttribute("aria-selected")).toBe("false");
    expect(other.querySelector(".lucide-check")).toBeNull();
  });

  it("a pick reports the value both ways and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    render(<Controlled onValueChange={onValueChange} onChange={onChange} />);
    await user.click(trigger());
    await user.click(screen.getByRole("option", { name: "passthrough" }));
    expect(onValueChange).toHaveBeenCalledWith("passthrough");
    expect(onChange).toHaveBeenCalledWith({ target: { value: "passthrough", name: undefined } });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(trigger().textContent).toBe("passthrough");
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
  });

  it("Escape closes the list and refocuses the trigger", async () => {
    const user = userEvent.setup();
    render(<Controlled initial="replay" />);
    await user.click(trigger());
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
  });

  it("Tab in an open list closes it and moves to the next control; Shift+Tab to the previous", async () => {
    const user = userEvent.setup();
    render(<Controlled initial="replay" />);
    await user.click(trigger());
    await user.keyboard("{Tab}");
    expect(screen.queryByRole("listbox")).toBeNull();
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "after" })),
    );
    await user.click(trigger());
    await user.keyboard("{Shift>}{Tab}{/Shift}");
    expect(screen.queryByRole("listbox")).toBeNull();
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "before" })),
    );
  });

  it("Tab from an open list counts a summary as a stop and skips fields in a closed details", async () => {
    const user = userEvent.setup();
    render(
      <>
        <details>
          <summary>Advanced</summary>
          <button type="button">hidden inside</button>
        </details>
        <Select aria-label="Start policy" value="always_start" options={["always_start"]} />
        <details>
          <summary>More</summary>
          <input aria-label="collapsed field" />
        </details>
      </>,
    );
    const policy = screen.getByRole("combobox", { name: "Start policy" });
    await user.click(policy);
    await user.keyboard("{Shift>}{Tab}{/Shift}");
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Advanced"));
    await user.click(policy);
    await user.keyboard("{Tab}");
    await waitFor(() => expect(document.activeElement?.textContent).toBe("More"));
  });

  it("disabled options can't be picked", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Controlled initial="replay" onValueChange={onValueChange} />);
    await user.click(trigger());
    const disabled = screen.getByRole("option", { name: "replay_with_delay" });
    expect(disabled.getAttribute("aria-disabled")).toBe("true");
    await user.click(disabled);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("shows descriptions as second lines in the list, never in the trigger", async () => {
    const user = userEvent.setup();
    render(<Controlled initial="replay" />);
    expect(trigger().textContent).toBe("replay");
    await user.click(trigger());
    // The option is named by its label alone; the description is a second line.
    const option = screen.getByRole("option", { name: "replay" });
    expect(within(option).getByText("Answers from recorded entries").className).toContain(
      "text-muted-foreground",
    );
  });

  it("renders groups as labelled groups", async () => {
    const user = userEvent.setup();
    render(
      <Select
        aria-label="Fault spec"
        groups={[
          { label: "Inline", options: ["latency", "hang"] },
          { label: "Network", options: ["reset"] },
        ]}
      />,
    );
    await user.click(screen.getByRole("combobox", { name: "Fault spec" }));
    const groups = screen.getAllByRole("group");
    expect(groups).toHaveLength(2);
    expect(within(groups[1] as HTMLElement).getByText("Network")).toBeTruthy();
    expect(within(groups[1] as HTMLElement).getByRole("option", { name: "reset" })).toBeTruthy();
  });

  it("an option whose value is empty shows its label and reports the empty value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Controlled
        initial=""
        options={[{ value: "", label: "zeus default" }, "users-10k"]}
        onValueChange={onValueChange}
      />,
    );
    expect(trigger().textContent).toBe("zeus default");
    await user.click(trigger());
    expect(screen.getByRole("option", { name: "zeus default" }).getAttribute("data-value")).toBe(
      "",
    );
    await user.click(screen.getByRole("option", { name: "users-10k" }));
    await user.click(trigger());
    await user.click(screen.getByRole("option", { name: "zeus default" }));
    expect(onValueChange).toHaveBeenLastCalledWith("");
    expect(trigger().textContent).toBe("zeus default");
  });

  it("carries each option's value in data-value", async () => {
    const user = userEvent.setup();
    render(<Controlled initial="replay" />);
    await user.click(trigger());
    expect(screen.getAllByRole("option").map((o) => o.getAttribute("data-value"))).toEqual([
      "passthrough",
      "replay",
      "replay_with_delay",
    ]);
  });

  it("invalid sets aria-invalid; sm is 28px", () => {
    render(<Select aria-label="Mode" invalid size="sm" options={["a"]} />);
    const el = screen.getByRole("combobox", { name: "Mode" });
    expect(el.getAttribute("aria-invalid")).toBe("true");
    expect(el.className).toContain("h-control-sm");
    expect(el.className).not.toContain("h-control-md");
  });

  it("inside a Field, takes the label and the help through aria-describedby", () => {
    render(
      <Field label="Key strategy" help="How requests are matched to recorded entries.">
        <Select options={["canonical_v2"]} value="canonical_v2" />
      </Field>,
    );
    const el = screen.getByRole("combobox", { name: "Key strategy" });
    const ids = (el.getAttribute("aria-describedby") ?? "").split(" ");
    expect(document.getElementById(ids[0] ?? "")?.textContent).toBe(
      "How requests are matched to recorded entries.",
    );
  });
});
