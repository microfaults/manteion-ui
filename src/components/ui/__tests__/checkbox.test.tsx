import { Checkbox } from "@/components/ui/checkbox";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

function Controlled(props: { onChange?: (v: boolean) => void }) {
  const [checked, setChecked] = useState(false);
  return (
    <Checkbox
      label="Enable cache box"
      checked={checked}
      onCheckedChange={(v) => {
        setChecked(v);
        props.onChange?.(v);
      }}
    />
  );
}

describe("Checkbox", () => {
  it("toggles when its label is clicked, and the label names the box", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const box = screen.getByRole("checkbox", { name: "Enable cache box" });
    expect(box.getAttribute("aria-checked")).toBe("false");
    await user.click(screen.getByText("Enable cache box"));
    expect(box.getAttribute("aria-checked")).toBe("true");
    expect(onChange).toHaveBeenLastCalledWith(true);
    await user.click(screen.getByText("Enable cache box"));
    expect(box.getAttribute("aria-checked")).toBe("false");
  });

  it("toggles with Space", async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    const box = screen.getByRole("checkbox");
    box.focus();
    await user.keyboard(" ");
    expect(box.getAttribute("aria-checked")).toBe("true");
  });

  it("is mixed with a minus glyph when indeterminate, and reports true on click", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox aria-label="Select all" indeterminate onCheckedChange={onChange} />);
    const box = screen.getByRole("checkbox", { name: "Select all" });
    expect(box.getAttribute("aria-checked")).toBe("mixed");
    expect(box.getAttribute("data-state")).toBe("indeterminate");
    const glyph = box.querySelector("svg");
    expect(glyph?.getAttribute("class")).toContain("lucide-minus");
    expect(glyph?.getAttribute("aria-hidden")).toBe("true");
    expect(box.className).toContain("data-[state=indeterminate]:bg-primary");
    await user.click(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("shows a check glyph when checked", () => {
    render(<Checkbox aria-label="Row" checked />);
    const glyph = screen.getByRole("checkbox").querySelector("svg");
    expect(glyph?.getAttribute("class")).toContain("lucide-check");
  });

  it("uses the description as the accessible description", () => {
    render(<Checkbox label="persist_cache" description="Keep recordings after the phase" />);
    const box = screen.getByRole("checkbox", { name: "persist_cache" });
    expect(screen.getByRole("checkbox", { description: "Keep recordings after the phase" })).toBe(
      box,
    );
  });

  it("generates distinct ids for labelled boxes without one", () => {
    render(
      <>
        <Checkbox label="One" />
        <Checkbox label="Two" />
      </>,
    );
    const [a, b] = screen.getAllByRole("checkbox");
    expect(a?.id).toBeTruthy();
    expect(a?.id).not.toBe(b?.id);
  });

  it("marks an invalid box with aria-invalid and the destructive border", () => {
    render(<Checkbox aria-label="Agree" invalid />);
    const box = screen.getByRole("checkbox", { name: "Agree" });
    expect(box.getAttribute("aria-invalid")).toBe("true");
    expect(box.className).toContain("border-destructive");
    expect(box.className).not.toContain("border-primary");
  });

  it("keeps className on the box and draws the token edge", () => {
    render(<Checkbox aria-label="Pick" className="size-3.5" />);
    const box = screen.getByRole("checkbox");
    expect(box.className).toContain("size-3.5");
    expect(box.className).not.toContain("size-4");
    expect(box.className).toContain("border-input");
    expect(box.className).toContain("before:-inset-1");
    expect(box.className).not.toMatch(/focus-visible:(outline-none|ring)/);
  });
});
