import { buttonVariants } from "@/components/ui/button";
import { describe, expect, it } from "vitest";

describe("buttonVariants", () => {
  it.each(["primary", "default"] as const)("%s uses the primary hover and pressed tokens", (v) => {
    const cls = buttonVariants({ variant: v });
    expect(cls).toContain("hover:bg-primary-hover");
    expect(cls).toContain("active:bg-primary-active");
    expect(cls).not.toContain("/90");
  });

  it("destructive uses the destructive hover and pressed tokens", () => {
    const cls = buttonVariants({ variant: "destructive" });
    expect(cls).toContain("hover:bg-destructive-hover");
    expect(cls).toContain("active:bg-destructive-active");
    expect(cls).not.toContain("/90");
  });

  it("outline takes border-strong, leaving input to form controls", () => {
    const cls = buttonVariants({ variant: "outline" });
    expect(cls).toContain("border-border-strong");
    expect(cls).not.toContain("border-input");
  });
});
