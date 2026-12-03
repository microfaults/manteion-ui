import { InlineId } from "@/components/ui/inline-id";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

describe("InlineId", () => {
  it("shows the cut value, reads the full one and titles it", () => {
    const { container } = render(<InlineId value="exp-4f2a1c9e" maxChars={9} />);
    const chip = container.firstChild as HTMLElement;
    const visible = screen.getByText("exp-…1c9e");
    expect(visible.getAttribute("aria-hidden")).toBe("true");
    const full = screen.getByText("exp-4f2a1c9e");
    expect(full.className).toContain("sr-only");
    expect(chip.getAttribute("title")).toBe("exp-4f2a1c9e");
  });

  it("shows a short value as is", () => {
    const { container } = render(<InlineId value="rule-014" maxChars={12} />);
    const text = screen.getByText("rule-014");
    expect(text.getAttribute("aria-hidden")).toBeNull();
    expect((container.firstChild as HTMLElement).getAttribute("title")).toBeNull();
  });

  it("copies the full value", async () => {
    const user = userEvent.setup();
    render(<InlineId value="exp-4f2a1c9e" maxChars={9} copyable />);
    await user.click(screen.getByRole("button", { name: "Copy id" }));
    expect(await navigator.clipboard.readText()).toBe("exp-4f2a1c9e");
  });

  it("names the value in the copy label when it is not cut", () => {
    render(<InlineId value="rule-014" copyable />);
    expect(screen.getByRole("button", { name: "Copy rule-014" })).not.toBeNull();
  });
});
