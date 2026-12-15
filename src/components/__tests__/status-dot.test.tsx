import { StatusDot } from "@/components/status-dot";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("StatusDot", () => {
  it("draws the unknown dot in the status-unknown token, not a dimmed foreground", () => {
    const { container } = render(<StatusDot status="unknown" label="unknown" />);
    const dot = container.querySelector("span[aria-hidden]");
    expect(dot?.className).toContain("bg-status-unknown");
    expect(dot?.className).not.toContain("bg-muted-foreground");
  });
});

describe("StatusDot words and names", () => {
  it("shows the status's word by default", () => {
    render(<StatusDot status="degraded" />);
    expect(screen.getByText("Degraded")).toBeTruthy();
  });

  it("label={false} hides the word and names the dot instead", () => {
    render(<StatusDot status="down" label={false} />);
    expect(screen.getByRole("img", { name: "Down" })).toBeTruthy();
    expect(screen.queryByText("Down")).toBeNull();
  });

  it("draws complete in the healthy tone, and pulses on request", () => {
    const { container } = render(<StatusDot status="complete" pulse />);
    const dot = container.querySelector("span[aria-hidden]");
    expect(dot?.className).toContain("bg-status-healthy");
    expect(dot?.className).toContain("animate-pulse");
  });

  it("small uses the small type style", () => {
    render(<StatusDot status="healthy" small />);
    expect(screen.getByText("Healthy").className).toContain("text-small");
  });
});
