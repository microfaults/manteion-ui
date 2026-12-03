import { Combobox } from "@/components/ui/combobox";
import type { SelectOption } from "@/components/ui/select";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

const SERVICES: SelectOption[] = [
  { value: "frontend", label: "frontend" },
  { value: "cartservice", label: "cartservice", disabled: true },
  { value: "productcatalogservice", label: "productcatalogservice" },
  { value: "checkoutservice", label: "checkoutservice" },
  { value: "currencyservice", label: "currencyservice" },
];

function setup(props: Partial<React.ComponentProps<typeof Combobox>> = {}) {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <div>
      <Combobox aria-label="Service" options={SERVICES} onValueChange={onValueChange} {...props} />
      <button type="button">Elsewhere</button>
    </div>,
  );
  const input = screen.getByRole("combobox", { name: "Service" });
  return { user, onValueChange, input };
}

const optionNames = () => screen.getAllByRole("option").map((o) => o.textContent);

describe("Combobox", () => {
  it("is a list-autocomplete combobox whose list is controlled only while open", async () => {
    const { user, input } = setup();
    expect(input.tagName).toBe("INPUT");
    expect(input.getAttribute("aria-autocomplete")).toBe("list");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.hasAttribute("aria-controls")).toBe(false);
    expect(input.getAttribute("autocomplete")).toBe("off");
    expect(input.getAttribute("placeholder")).toBe("Search…");
    expect(input.className).toContain("border-input");
    expect(input.className).toContain("pr-9");
    expect(screen.queryByRole("listbox")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Show all" }));
    expect(input.getAttribute("aria-expanded")).toBe("true");
    const list = screen.getByRole("listbox");
    expect(input.getAttribute("aria-controls")).toBe(list.id);
    expect(optionNames()).toHaveLength(SERVICES.length);
    expect(document.activeElement).toBe(input);
    expect(screen.getByRole("button", { name: "Close list" })).toBeTruthy();
  });

  it("filters anywhere in the label, case-insensitively, and marks the match", async () => {
    const { user, input } = setup();
    await user.type(input, "CATALOG");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    const [only] = options;
    expect(only?.textContent).toBe("productcatalogservice");
    const mark = only?.querySelector("mark");
    expect(mark?.textContent).toBe("catalog");
    expect(mark?.className).toContain("bg-transparent");
    expect(mark?.className).toContain("font-semibold");
    expect(mark?.className).toContain("text-current");
  });

  it("ArrowDown opens the list and points aria-activedescendant at the highlighted option", async () => {
    const { user, input } = setup();
    input.focus();
    await user.keyboard("{ArrowDown}");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    const first = screen.getByRole("option", { name: "frontend" });
    expect(input.getAttribute("aria-activedescendant")).toBe(first.id);
    expect(first.className).toContain("bg-accent");
  });

  it("the arrows skip disabled options", async () => {
    const { user, input } = setup();
    input.focus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    const catalog = screen.getByRole("option", { name: "productcatalogservice" });
    expect(input.getAttribute("aria-activedescendant")).toBe(catalog.id);
    await user.keyboard("{ArrowUp}");
    const frontend = screen.getByRole("option", { name: "frontend" });
    expect(input.getAttribute("aria-activedescendant")).toBe(frontend.id);
  });

  it("Enter picks the highlighted option, shows its label and closes the list", async () => {
    const { user, input, onValueChange } = setup();
    await user.type(input, "check");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("checkoutservice");
    expect((input as HTMLInputElement).value).toBe("checkoutservice");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("listbox")).toBeNull();

    await user.click(input);
    const chosen = screen.getByRole("option", { name: "checkoutservice" });
    expect(chosen.getAttribute("aria-selected")).toBe("true");
    expect(chosen.className).toContain("font-medium");
    expect(chosen.querySelector("svg")).not.toBeNull();
  });

  it("clicking an option picks it", async () => {
    const { user, input, onValueChange } = setup();
    await user.click(input);
    await user.click(screen.getByRole("option", { name: "currencyservice" }));
    expect(onValueChange).toHaveBeenCalledWith("currencyservice");
    expect((input as HTMLInputElement).value).toBe("currencyservice");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("Escape restores the chosen label; a second Escape clears the text and the value", async () => {
    const { user, input, onValueChange } = setup({ defaultValue: "frontend" });
    expect((input as HTMLInputElement).value).toBe("frontend");
    await user.clear(input);
    await user.type(input, "curr");
    await user.keyboard("{Escape}");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect((input as HTMLInputElement).value).toBe("frontend");
    expect(onValueChange).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    expect((input as HTMLInputElement).value).toBe("");
    expect(onValueChange).toHaveBeenCalledWith("");
  });

  it("says what found nothing in a status line", async () => {
    const { user, input } = setup();
    await user.type(input, "zzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByRole("status").textContent).toBe("No matches for “zzz”");
  });

  it("an outside pointerdown closes the list and restores the label", async () => {
    const { user, input } = setup({ defaultValue: "frontend" });
    await user.clear(input);
    await user.type(input, "cart");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect((input as HTMLInputElement).value).toBe("frontend");
  });

  it("Tab closes the list and moves focus on", async () => {
    const { user, input } = setup();
    await user.click(input);
    await user.tab();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Elsewhere" }));
  });

  it("works controlled", async () => {
    function Controlled() {
      const [value, setValue] = useState("frontend");
      return (
        <>
          <Combobox
            aria-label="Service"
            options={SERVICES}
            value={value}
            onValueChange={setValue}
          />
          <output>{value || "none"}</output>
        </>
      );
    }
    const user = userEvent.setup();
    render(<Controlled />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.click(screen.getByRole("option", { name: "checkoutservice" }));
    expect(screen.getByRole("status").textContent).toBe("checkoutservice");
    expect((input as HTMLInputElement).value).toBe("checkoutservice");
  });

  it("renders group labels, and the rule only between shown groups", async () => {
    const { user, input } = setup({
      options: undefined,
      groups: [
        { label: "Edge", options: ["frontend"] },
        { label: "Core", options: ["cartservice", "checkoutservice"] },
      ],
    });
    await user.click(input);
    const edge = screen.getByRole("group", { name: "Edge" });
    const core = screen.getByRole("group", { name: "Core" });
    expect(within(edge).getAllByRole("option")).toHaveLength(1);
    expect(within(core).getAllByRole("option")).toHaveLength(2);
    expect(core.className).toContain("border-t");

    await user.type(input, "check");
    expect(screen.queryByRole("group", { name: "Edge" })).toBeNull();
    expect(screen.getByRole("group", { name: "Core" }).className).not.toContain("border-t");
  });
});
