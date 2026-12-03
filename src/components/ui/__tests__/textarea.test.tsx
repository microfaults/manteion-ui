import { Textarea } from "@/components/ui/textarea";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("Textarea", () => {
  it("is mono by default, on the sunken well, with spellcheck off", () => {
    render(<Textarea aria-label="Rule JSON" />);
    const el = screen.getByRole("textbox", { name: "Rule JSON" });
    expect(el.className).toContain("font-mono");
    expect(el.className).toContain("bg-surface-sunken");
    expect(el.className).toContain("min-h-[88px]");
    expect(el.getAttribute("spellcheck")).toBe("false");
  });

  it("prose drops mono and the well", () => {
    render(<Textarea aria-label="Description" mono={false} />);
    const el = screen.getByRole("textbox", { name: "Description" });
    expect(el.className).not.toContain("font-mono");
    expect(el.className).toContain("bg-background");
    expect(el.className).toContain("text-body");
    expect(el.getAttribute("spellcheck")).toBeNull();
  });

  it("invalid sets aria-invalid", () => {
    render(<Textarea aria-label="Rule JSON" invalid />);
    expect(screen.getByRole("textbox").getAttribute("aria-invalid")).toBe("true");
  });
});
