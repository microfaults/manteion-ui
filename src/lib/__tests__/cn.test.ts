import { cn } from "@/lib/utils";
import { describe, expect, it } from "vitest";

// cn() must know the design-system keys from tailwind.config.ts, or
// tailwind-merge drops them as conflicts of the wrong group.
describe("cn with the design-system keys", () => {
  it("keeps a type key next to a text colour", () => {
    expect(cn("font-mono text-mono-label uppercase text-muted-foreground")).toBe(
      "font-mono text-mono-label uppercase text-muted-foreground",
    );
  });

  it("treats type keys as font sizes", () => {
    expect(cn("text-xs", "text-small")).toBe("text-small");
    expect(cn("text-small", "text-xs")).toBe("text-xs");
  });

  it("keeps the mono colour beside the mono-value size", () => {
    expect(cn("text-mono", "text-mono-value")).toBe("text-mono text-mono-value");
  });

  it("merges shadow, z-index, duration, easing and spacing keys", () => {
    expect(cn("shadow-sm", "shadow-popover")).toBe("shadow-popover");
    expect(cn("z-10", "z-sticky")).toBe("z-sticky");
    expect(cn("duration-200", "duration-fast")).toBe("duration-fast");
    expect(cn("ease-in", "ease-standard")).toBe("ease-standard");
    expect(cn("h-9", "h-control-md")).toBe("h-control-md");
  });

  it("merges colour tokens as colours", () => {
    expect(cn("bg-primary-muted", "bg-accent")).toBe("bg-accent");
  });
});
