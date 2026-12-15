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

  it("never cuts the title below 900px: the meta and actions wrap first", async () => {
    // The sample run's id: 26 mono characters beside a status pill.
    renderWithRouter(
      <PageHeader
        title="exp-sample-catalog-latency"
        mono
        crumbs={[{ label: "Experiments", to: "/experiments" }]}
        meta={<span>Completed</span>}
        actions={<button type="button">Delete</button>}
      />,
    );
    const h1 = await screen.findByRole("heading", { level: 1, name: "exp-sample-catalog-latency" });
    const header = h1.closest("header") as HTMLElement;
    const group = h1.closest("[data-part=title-group]") as HTMLElement;
    // Narrow: the header wraps, and the title group's basis is the title's
    // own width, so the pill and the button drop to a second row rather than
    // squeezing it.
    expect(header.className).toContain("max-nav:flex-wrap");
    expect(header.className).toContain("max-nav:h-auto");
    expect(group.className).toContain("max-nav:flex-[1_1_auto]");
    expect(group.className).not.toContain("14rem");
    // A title longer than the whole row wraps instead of ending in "…".
    expect(h1.className).toContain("max-nav:whitespace-normal");
    expect(h1.className).toContain("max-nav:[overflow-wrap:anywhere]");
    // The meta and the actions are their own flex items, so they can wrap.
    const actions = screen
      .getByRole("button", { name: "Delete" })
      .closest("[data-part=actions]") as HTMLElement;
    expect(actions.parentElement).toBe(header);
    expect(group.contains(actions)).toBe(false);
    const meta = screen.getByText("Completed").closest("[data-part=meta]") as HTMLElement;
    expect(meta.parentElement).toBe(header);
    expect(group.contains(meta)).toBe(false);
    // Wide: one 56px row, the title truncating first, unchanged.
    expect(header.className).toContain("h-topbar");
    expect(h1.className).toContain("truncate");
  });
});
