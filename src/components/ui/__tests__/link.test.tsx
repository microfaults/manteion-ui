import { Link, TextLink } from "@/components/ui/link";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("TextLink", () => {
  it("underlines inline links in primary", () => {
    render(<TextLink href="/about">About this demo</TextLink>);
    const cls = screen.getByRole("link", { name: "About this demo" }).className;
    expect(cls).toContain("text-primary");
    expect(cls).toContain("underline");
    expect(cls).toContain("underline-offset-4");
  });

  it("standalone links drop the underline and can carry a hidden arrow", () => {
    render(
      <TextLink href="/experiments/exp-1" variant="standalone" arrow>
        Open experiment
      </TextLink>,
    );
    const link = screen.getByRole("link", { name: "Open experiment" });
    expect(link.className).toContain("no-underline");
    const arrow = link.querySelector("svg");
    expect(arrow?.getAttribute("class")).toContain("lucide-arrow-right");
    expect(arrow?.getAttribute("aria-hidden")).toBe("true");
  });

  it("external links open a new tab and say so to screen readers", () => {
    render(
      <TextLink href="https://github.com/microfaults" external>
        Source
      </TextLink>,
    );
    const link = screen.getByRole("link", { name: "Source (opens in a new tab)" });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noreferrer");
    expect(screen.getByText("(opens in a new tab)").className).toContain("sr-only");
  });

  it("muted links use the muted foreground", () => {
    render(
      <TextLink href="/x" variant="muted">
        details
      </TextLink>,
    );
    expect(screen.getByRole("link", { name: "details" }).className).toContain(
      "text-muted-foreground",
    );
  });
});

describe("Link", () => {
  it("resolves typed router params to an href", async () => {
    renderWithRouter(
      <Link to="/phases/$phaseId" params={{ phaseId: "ph-1" }}>
        Phase
      </Link>,
    );
    const link = await screen.findByRole("link", { name: "Phase" });
    expect(link.getAttribute("href")).toBe("/phases/ph-1");
    expect(link.className).toContain("underline");
  });
});
