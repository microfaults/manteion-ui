import { Switch } from "@/components/ui/switch";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

describe("Switch", () => {
  it("is a switch that reports its state", () => {
    render(<Switch aria-label="Enabled" defaultChecked />);
    const sw = screen.getByRole("switch", { name: "Enabled" });
    expect(sw.getAttribute("aria-checked")).toBe("true");
  });

  it("toggles with Space and with Enter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Switch aria-label="Auto-refresh" onCheckedChange={onChange} />);
    const sw = screen.getByRole("switch");
    sw.focus();
    await user.keyboard(" ");
    expect(sw.getAttribute("aria-checked")).toBe("true");
    await user.keyboard("{Enter}");
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it("is 36×20 with a 16px thumb by default and 28×16 with a 12px thumb at sm", () => {
    const { rerender } = render(<Switch aria-label="Cache box" />);
    let sw = screen.getByRole("switch");
    let thumb = sw.querySelector("span");
    expect(sw.className).toContain("h-5 w-9");
    expect(thumb?.className).toContain("size-4");
    expect(thumb?.className).toContain("data-[state=checked]:translate-x-4");

    rerender(<Switch aria-label="Cache box" size="sm" />);
    sw = screen.getByRole("switch");
    thumb = sw.querySelector("span");
    expect(sw.className).toContain("h-4 w-7");
    expect(sw.className).not.toContain("h-5");
    expect(thumb?.className).toContain("size-3");
    expect(thumb?.className).toContain("data-[state=checked]:translate-x-3");
    expect(sw.className).toContain("bg-input");
    expect(sw.className).toContain("data-[state=checked]:bg-primary");
  });

  it("is named by its label, which toggles it when clicked", async () => {
    const user = userEvent.setup();
    render(<Switch label="Enabled" />);
    const sw = screen.getByRole("switch", { name: "Enabled" });
    await user.click(screen.getByText("Enabled"));
    expect(sw.getAttribute("aria-checked")).toBe("true");
  });

  it("forwards Radix props", () => {
    render(<Switch aria-label="Locked" disabled checked onCheckedChange={() => {}} />);
    const sw = screen.getByRole("switch");
    expect((sw as HTMLButtonElement).disabled).toBe(true);
    expect(sw.getAttribute("aria-checked")).toBe("true");
  });
});
