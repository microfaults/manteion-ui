import { PageHeader } from "@/components/layout/topbar";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { act, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

describe("PageHeader", () => {
  it("leads with the environment, then the ancestors, then the title as the only h1", async () => {
    renderWithRouter(
      <PageHeader
        title="exp-sample-catalog-latency"
        crumbs={[{ label: "Experiments", to: "/experiments" }]}
        mono
      />,
    );
    const nav = await screen.findByRole("navigation", { name: "Breadcrumb" });
    const items = within(nav).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual(["online-boutique/", "Experiments/"]);
    expect(within(nav).getByRole("link", { name: "Experiments" }).getAttribute("href")).toBe(
      "/experiments",
    );
    for (const sep of within(nav).getAllByText("/")) {
      expect(sep.getAttribute("aria-hidden")).toBe("true");
    }
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent).toBe("exp-sample-catalog-latency");
    expect(headings[0]?.className).toContain("font-mono");
  });

  it("names the document after the page, and gives it back on unmount", async () => {
    function Switcher() {
      const [title, setTitle] = useState("Rules");
      return (
        <>
          <PageHeader title={title} />
          <button type="button" onClick={() => setTitle("Faults")}>
            switch
          </button>
        </>
      );
    }
    const { unmount } = renderWithRouter(<Switcher />);
    await screen.findByRole("heading", { level: 1, name: "Rules" });
    expect(document.title).toBe("Rules · Manteion");
    act(() => screen.getByRole("button", { name: "switch" }).click());
    expect(document.title).toBe("Faults · Manteion");
    unmount();
    expect(document.title).toBe("Manteion");
  });

  it("swaps the crumbs for a back link below 900px", async () => {
    renderWithRouter(
      <PageHeader title="New experiment" crumbs={[{ label: "Experiments", to: "/experiments" }]} />,
    );
    const back = await screen.findByRole("link", { name: "Back to Experiments" });
    expect(back.getAttribute("href")).toBe("/experiments");
    expect(back.className).toContain("nav:hidden");
    expect(screen.getByRole("navigation", { name: "Breadcrumb" }).className).toContain(
      "max-nav:hidden",
    );
  });

  it("has no back link when no ancestor links anywhere", async () => {
    renderWithRouter(<PageHeader title="Environments" crumbs={["Settings"]} />);
    await screen.findByRole("heading", { level: 1, name: "Environments" });
    expect(screen.queryByRole("link", { name: /Back to/ })).toBeNull();
  });

  it("renders actions, meta and the tab band", async () => {
    renderWithRouter(
      <PageHeader
        title="Rules"
        meta={<span>3 enabled</span>}
        actions={<button type="button">New rule</button>}
        tabs={<div role="tablist" aria-label="Views" />}
      />,
    );
    expect(await screen.findByRole("button", { name: "New rule" })).toBeTruthy();
    expect(screen.getByText("3 enabled")).toBeTruthy();
    expect(screen.getByRole("tablist", { name: "Views" })).toBeTruthy();
  });
});
