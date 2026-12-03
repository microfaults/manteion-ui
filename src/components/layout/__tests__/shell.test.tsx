import { Shell } from "@/components/layout/shell";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ isMock: true }));
vi.mock("@/lib/env", () => ({
  get IS_MOCK() {
    return env.isMock;
  },
}));

const BAR_TEXT =
  "No cluster is attached. Numbers are generated in your browser, except the sample run, which replays recorded figures.";
const NOTICE_TEXT = "Built for desktop widths. Some panels will not fit on this screen.";

const renderShell = () => renderWithRouter(<Shell>page body</Shell>);

describe("Shell", () => {
  beforeEach(() => {
    env.isMock = true;
    sessionStorage.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the simulated-data bar with a link to the demo page when mocked", async () => {
    renderShell();
    expect(await screen.findByText("Simulated data")).toBeTruthy();
    expect(screen.getByText(BAR_TEXT)).toBeTruthy();
    expect(screen.getByRole("link", { name: "About this demo" }).getAttribute("href")).toBe("/");
    expect(screen.getByText("page body")).toBeTruthy();
  });

  it("keeps wide content inside the content column below the nav breakpoint", async () => {
    // A document wider than the phone makes the layout viewport larger than
    // the visible one, and Select lists then open off-screen; the column
    // scrolls sideways on its own instead.
    renderShell();
    const column = (await screen.findByText("page body")).closest(
      "[data-testid=shell-content]",
    ) as HTMLElement;
    expect(column.className).toContain("max-nav:overflow-x-auto");
    expect(column.className).toContain("min-w-0");
    expect(within(column).getByText("Simulated data")).toBeTruthy();
  });

  it("resets the content column's sideways scroll when the route changes", async () => {
    const qc = new QueryClient();
    const rootRoute = createRootRoute({
      component: () => (
        <QueryClientProvider client={qc}>
          <Shell>
            <Outlet />
          </Shell>
        </QueryClientProvider>
      ),
    });
    const routes = ["/workflows", "/experiments"].map((path) =>
      createRoute({ getParentRoute: () => rootRoute, path, component: () => <p>{path}</p> }),
    );
    const router = createRouter({
      routeTree: rootRoute.addChildren(routes),
      history: createMemoryHistory({ initialEntries: ["/workflows"] }),
    });
    render(<RouterProvider router={router as never} />);
    const column = (await screen.findByText("/workflows")).closest(
      "[data-testid=shell-content]",
    ) as HTMLElement;
    // jsdom does not keep scroll offsets, so record what the shell sets.
    let scrollLeft = 0;
    Object.defineProperty(column, "scrollLeft", {
      configurable: true,
      get: () => scrollLeft,
      set: (v: number) => {
        scrollLeft = v;
      },
    });
    column.scrollLeft = 125; // a phone visitor swiped the wide page sideways
    await act(() => router.navigate({ to: "/experiments" }));
    expect(await screen.findByText("/experiments")).toBeTruthy();
    expect(column.scrollLeft).toBe(0);
  });

  it("has no simulated-data bar or desktop notice in operator builds", async () => {
    env.isMock = false;
    renderShell();
    expect(await screen.findByText("page body")).toBeTruthy();
    expect(screen.queryByText("Simulated data")).toBeNull();
    expect(screen.queryByText(BAR_TEXT)).toBeNull();
    expect(screen.queryByText(NOTICE_TEXT)).toBeNull();
  });

  it("shows a dismissible desktop notice that stays dismissed for the session", async () => {
    const { unmount } = renderShell();
    expect(await screen.findByText(NOTICE_TEXT)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText(NOTICE_TEXT)).toBeNull();
    unmount();

    renderShell();
    expect(await screen.findByText("page body")).toBeTruthy();
    expect(screen.queryByText(NOTICE_TEXT)).toBeNull();
  });

  it("sizes the notice for small screens and keeps only the bar's label and link there", async () => {
    renderShell();
    const notice = (await screen.findByText(NOTICE_TEXT)).closest("aside");
    expect(notice?.classList.contains("lg:hidden")).toBe(true);
    expect(screen.getByRole("button", { name: "Dismiss" }).classList.contains("size-8")).toBe(true);
    // Beside the sidebar a phone leaves the sentence a column one word wide,
    // so below sm the bar keeps its label and the link to the full notice.
    const sentence = screen.getByText(BAR_TEXT);
    expect(sentence.classList.contains("hidden")).toBe(true);
    expect(sentence.classList.contains("sm:block")).toBe(true);
    expect(screen.getByText("Simulated data").classList.contains("hidden")).toBe(false);
    const about = screen.getByRole("link", { name: "About this demo" });
    expect(about.classList.contains("hidden")).toBe(false);
  });

  it.each([true, false])("brands the sidebar Manteion with the mark (mock %s)", async (isMock) => {
    env.isMock = isMock;
    renderShell();
    const nav = await screen.findByRole("navigation", { name: "Primary" });
    expect(within(nav).getByText("Manteion")).toBeTruthy();
    expect(within(nav).queryByText("Faults Lab")).toBeNull();
    expect(nav.querySelector('img[src="/favicon.svg"]')).not.toBeNull();
  });

  it("still shows and dismisses the notice when sessionStorage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    renderShell();
    expect(await screen.findByText(NOTICE_TEXT)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText(NOTICE_TEXT)).toBeNull();
  });
});
