import { middle } from "@/lib/utils";
import { describe, expect, it } from "vitest";

describe("middle", () => {
  it("keeps the head and the tail around an ellipsis", () => {
    expect(middle("exp-4f2a1c9e", 9)).toBe("exp-…1c9e");
  });

  it("gives the head the odd character", () => {
    expect(middle("abcdefghij", 6)).toBe("abc…ij");
  });

  it("leaves values at or under max unchanged", () => {
    expect(middle("exp-4f2a", 8)).toBe("exp-4f2a");
    expect(middle("exp", 8)).toBe("exp");
  });

  it("leaves values unchanged without a max", () => {
    expect(middle("exp-4f2a1c9e")).toBe("exp-4f2a1c9e");
  });
});
