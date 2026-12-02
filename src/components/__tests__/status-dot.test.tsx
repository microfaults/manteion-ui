import { StatusDot } from "@/components/status-dot";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("StatusDot", () => {
  it("draws the unknown dot in the status-unknown token, not a dimmed foreground", () => {
    const { container } = render(<StatusDot status="unknown" label="unknown" />);
    const dot = container.querySelector("span[aria-hidden]");
    expect(dot?.className).toContain("bg-status-unknown");
    expect(dot?.className).not.toContain("bg-muted-foreground");
  });
});
