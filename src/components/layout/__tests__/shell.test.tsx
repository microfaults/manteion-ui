import { DEMO_COPY } from "@/components/layout/demo-copy";
import { SIDEBAR_STORAGE_KEY, Shell } from "@/components/layout/shell";
import { PageHeader } from "@/components/layout/topbar";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { mockViewport } from "@/test-utils/viewport";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ isMock: true }));
vi.mock("@/lib/env", () => ({
  get IS_MOCK() {
    return env.isMock;
  },
}));

const BAR_TEXT = DEMO_COPY.simulated.detail;
const NOTICE_TEXT = "Built for desktop widths. Some panels will not fit on this screen.";

let restoreViewport: (() => void) | null = null;

const renderShell = () => renderWithRouter(<Shell>page body</Shell>);

describe("Shell", () => {
  beforeEach(() => {
    env.isMock = true;
    sessionStorage.clear();
    localStorage.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    restoreViewport?.();
    restoreViewport = null;
  });

  it("shows the demo notice with a link to the demo page's card when mocked", async () => {
    renderShell();
    expect(await screen.findByRole("complementary", { name: "Simulated data" })).toBeTruthy();
    expect(screen.getByText(BAR_TEXT)).toBeTruthy();
    expect(screen.getByRole("link", { name: "About this demo" }).getAttribute("href")).toBe(
      "/#about",
    );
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

  it("has no demo notice or desktop notice in operator builds", async () => {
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
    // A phone leaves the sentence a column one word wide, so below sm the
    // bar keeps its label and the link to the full notice.
    const sentence = screen.getByText(BAR_TEXT);
    expect(sentence.classList.contains("max-sm:hidden")).toBe(true);
    expect(screen.getByText("Simulated data").classList.contains("max-sm:hidden")).toBe(false);
    const about = screen.getByRole("link", { name: "About this demo" });
    expect(about.classList.contains("max-sm:hidden")).toBe(false);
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

  it("collapses the sidebar to the rail with the foot button and remembers it", async () => {
    const user = userEvent.setup();
    const { unmount } = renderShell();
    const nav = await screen.findByRole("navigation", { name: "Primary" });
    expect(nav.className).toContain("w-sidebar");
    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(nav.className).toContain("w-rail");
    expect(within(nav).getByRole("link", { name: "Rules" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeTruthy();
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("1");
    unmount();

    renderShell();
    const again = await screen.findByRole("navigation", { name: "Primary" });
    expect(again.className).toContain("w-rail");
    await user.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(again.className).toContain("w-sidebar");
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("0");
  });

  it("toggles the rail with [ unless the key belongs to a field or has a modifier", async () => {
    renderWithRouter(
      <Shell>
        <input aria-label="Search" />
      </Shell>,
    );
    const nav = await screen.findByRole("navigation", { name: "Primary" });
    fireEvent.keyDown(document.body, { key: "[" });
    expect(nav.className).toContain("w-rail");
    fireEvent.keyDown(document.body, { key: "[", ctrlKey: true });
    expect(nav.className).toContain("w-rail");
    const input = screen.getByRole("textbox", { name: "Search" });
    input.focus();
    fireEvent.keyDown(input, { key: "[" });
    expect(nav.className).toContain("w-rail");
    fireEvent.keyDown(document.body, { key: "[" });
    expect(nav.className).toContain("w-sidebar");
  });

  it("renders expanded and still toggles when localStorage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    renderShell();
    const nav = await screen.findByRole("navigation", { name: "Primary" });
    expect(nav.className).toContain("w-sidebar");
    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(nav.className).toContain("w-rail");
  });

  it("marks the current page in the nav", async () => {
    renderWithRouter(<Shell>page body</Shell>, "/rules");
    const nav = await screen.findByRole("navigation", { name: "Primary" });
    expect(within(nav).getByRole("link", { name: "Rules" }).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(
      within(nav).getByRole("link", { name: "Faults" }).getAttribute("aria-current"),
    ).toBeNull();
  });

  it("puts the sidebar in a drawer below 900px", async () => {
    restoreViewport = mockViewport(390);
    const user = userEvent.setup();
    renderShell();
    await screen.findByText("page body");
    expect(screen.queryByRole("navigation", { name: "Primary" })).toBeNull();
    const menu = screen.getByRole("button", { name: "Open navigation" });
    expect(menu.getAttribute("aria-expanded")).toBe("false");

    await user.click(menu);
    const drawer = screen.getByRole("dialog", { name: "Navigation" });
    expect(drawer.getAttribute("aria-modal")).toBe("true");
    expect(within(drawer).getByRole("navigation", { name: "Primary" })).toBeTruthy();
    // No rail toggle in the drawer.
    expect(within(drawer).queryByRole("button", { name: "Collapse sidebar" })).toBeNull();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(menu);

    await user.click(menu);
    await user.click(
      within(screen.getByRole("dialog", { name: "Navigation" })).getByRole("link", {
        name: "Rules",
      }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.keyDown(document.body, { key: "[" });
    expect(screen.queryByRole("navigation", { name: "Primary" })).toBeNull();
  });

  it("shows the page title in the app bar below 900px", async () => {
    restoreViewport = mockViewport(390);
    const { unmount } = renderWithRouter(
      <Shell>
        <PageHeader title="Rules" />
      </Shell>,
    );
    const bar = (await screen.findByRole("button", { name: "Open navigation" }))
      .parentElement as HTMLElement;
    await waitFor(() => expect(within(bar).getByText("Rules")).toBeTruthy());
    unmount();

    renderShell();
    const bare = (await screen.findByRole("button", { name: "Open navigation" }))
      .parentElement as HTMLElement;
    expect(within(bare).getByText("Manteion")).toBeTruthy();
  });
});
