import { DEMO_COPY } from "@/components/layout/demo-copy";
import { DemoNotice } from "@/components/layout/demo-notice";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

const copy = DEMO_COPY.simulated;

describe("DemoNotice bar", () => {
  it("is a landmark named by its label, with an info glyph and the About link", async () => {
    renderWithRouter(<DemoNotice />);
    const bar = await screen.findByRole("complementary", { name: copy.label });
    expect(within(bar).getByText(copy.detail)).toBeTruthy();
    expect(within(bar).getByRole("link", { name: copy.link }).getAttribute("href")).toBe("/#about");
    expect(bar.querySelector("svg.lucide-info")).not.toBeNull();
    // Nothing is wrong: no status dot, and no dismiss control.
    expect(bar.querySelector(".bg-status-degraded")).toBeNull();
    expect(within(bar).queryByRole("button")).toBeNull();
  });

  it("keeps only the label and the link below 640px", async () => {
    renderWithRouter(<DemoNotice />);
    const bar = await screen.findByRole("complementary", { name: copy.label });
    expect(within(bar).getByText(copy.detail).className).toContain("max-sm:hidden");
    expect(within(bar).getByText("·").className).toContain("max-sm:hidden");
    expect(within(bar).getByText(copy.label).className).not.toContain("max-sm:hidden");
    expect(within(bar).getByRole("link").className).not.toContain("max-sm:hidden");
  });

  it("drops the detail when compact", async () => {
    renderWithRouter(<DemoNotice compact />);
    const bar = await screen.findByRole("complementary", { name: copy.label });
    expect(within(bar).queryByText(copy.detail)).toBeNull();
  });
});

describe("DemoNotice card", () => {
  it("is the #about landmark named by its title, with the facts", async () => {
    renderWithRouter(<DemoNotice variant="card" />);
    const card = await screen.findByRole("complementary", { name: copy.title });
    expect(card.id).toBe("about");
    expect(within(card).getByRole("heading", { level: 2, name: copy.title })).toBeTruthy();
    expect(within(card).getByText(copy.body)).toBeTruthy();
    expect(
      within(card)
        .getAllByRole("term")
        .map((t) => t.textContent),
    ).toEqual(["Simulated", "Recorded", "Why"]);
    expect(within(card).getAllByRole("definition")).toHaveLength(3);
  });
});
