import { Input } from "@/components/ui/input";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Search } from "lucide-react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

describe("Input", () => {
  it("is 36px by default and 28px at sm, in 14px type", () => {
    const { rerender } = render(<Input aria-label="Name" />);
    const input = screen.getByRole("textbox", { name: "Name" });
    expect(input.className).toContain("h-control-md");
    expect(input.className).toContain("text-body");
    expect(input.className).not.toContain("text-base");
    rerender(<Input aria-label="Name" size="sm" />);
    expect(input.className).toContain("h-control-sm");
    expect(input.className).not.toContain("h-control-md");
  });

  it("uses the input edge, the base focus outline with a ring border, and the mono style", () => {
    render(<Input aria-label="Rule id" mono />);
    const cls = screen.getByRole("textbox").className;
    expect(cls).toContain("border-input");
    expect(cls).toContain("focus-visible:border-ring");
    expect(cls).not.toContain("focus-visible:ring");
    expect(cls).toContain("font-mono text-mono-value text-mono");
  });

  it("invalid sets aria-invalid for the destructive edge", () => {
    render(<Input aria-label="Name" invalid />);
    const input = screen.getByRole("textbox");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.className).toContain("aria-[invalid=true]:border-destructive");
  });

  it("places a decorative leading icon and pads for it", () => {
    const { container } = render(<Input aria-label="Filter" leadingIcon={Search} />);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByRole("textbox").className).toContain("pl-8");
  });

  it("shows Clear while there is text, and calls onClear", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    function Harness() {
      const [value, setValue] = useState("");
      return (
        <Input
          aria-label="Filter"
          clearable
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onClear={() => {
            onClear();
            setValue("");
          }}
        />
      );
    }
    render(<Harness />);
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    await user.type(screen.getByRole("textbox"), "cart");
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("");
  });

  it("sits on the sunken well when read-only, and on muted when disabled", () => {
    render(<Input aria-label="Name" readOnly disabled />);
    const cls = screen.getByRole("textbox").className;
    expect(cls).toContain("read-only:bg-surface-sunken");
    expect(cls).toContain("disabled:bg-muted");
  });
});
