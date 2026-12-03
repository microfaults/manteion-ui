/**
 * The console's frame. It fills the window and never scrolls: each page's
 * header stays put and its body scrolls on its own.
 *
 * From 900px the sidebar sits on the left and collapses to a 56px rail on
 * request (the foot button or `[`); the choice is remembered. Below 900px an
 * app bar with the page title replaces it, and the menu button opens the
 * sidebar as a drawer. The demo build adds the DemoNotice bar and the desktop
 * notice.
 */
import { IconButton } from "@/components/ui/button";
import { BP_NAV, useMinWidth } from "@/lib/breakpoints";
import { IS_MOCK } from "@/lib/env";
import * as Dialog from "@radix-ui/react-dialog";
import { useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DemoNotice } from "./demo-notice";
import { DesktopNotice } from "./desktop-notice";
import { BRAND, PageTitleContext } from "./page-title";
import { Sidebar } from "./sidebar";

export const SIDEBAR_STORAGE_KEY = "manteion:sidebar-collapsed";

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
  } catch {
    // Blocked storage: the choice lasts until the next page load.
  }
}

/** Keys typed into a field belong to the field. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return true;
  const role = target.getAttribute("role");
  return role === "combobox" || role === "textbox" || role === "searchbox";
}

interface ShellProps {
  children: ReactNode;
}

export function Shell({ children }: ShellProps) {
  const wide = useMinWidth(BP_NAV);
  const rootRef = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [pageTitle, setPageTitle] = useState<string | null>(null);

  const toggle = useCallback(() => {
    setCollapsed((c) => {
      writeCollapsed(!c);
      return !c;
    });
  }, []);

  // `[` toggles the rail, unless the key belongs to a field, carries a
  // modifier, or was pressed in a layer outside the shell (an open dialog).
  useEffect(() => {
    if (!wide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "[" || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (isTyping(e.target)) return;
      const t = e.target;
      if (t !== document.body && !(t instanceof Node && rootRef.current?.contains(t))) return;
      e.preventDefault();
      toggle();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [wide, toggle]);

  return (
    <PageTitleContext.Provider value={setPageTitle}>
      <div
        ref={rootRef}
        className="flex h-full flex-col overflow-hidden bg-background text-foreground"
      >
        {IS_MOCK ? <DesktopNotice /> : null}
        <div className="flex min-h-0 flex-1">
          {wide ? <Sidebar collapsed={collapsed} onToggle={toggle} /> : null}
          <ContentColumn>
            {wide ? null : <AppBar title={pageTitle ?? BRAND} />}
            {IS_MOCK ? <DemoNotice /> : null}
            <main className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</main>
          </ContentColumn>
        </div>
      </div>
    </PageTitleContext.Provider>
  );
}

/** Below 900px: the menu button, the mark and the page title. */
function AppBar({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Any navigation closes the drawer, a nav item's included.
  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the path on purpose
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="flex h-topbar shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar px-2 text-sidebar-foreground">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <IconButton
            icon={Menu}
            label="Open navigation"
            tooltip={false}
            className="text-sidebar-foreground hover:bg-sidebar-accent"
          />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-drawer bg-backdrop animate-in fade-in-0 duration-base ease-out" />
          <Dialog.Content
            aria-modal="true"
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-drawer flex w-[min(280px,85%)] shadow-lg outline-none animate-in slide-in-from-left duration-slow ease-out"
          >
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <Sidebar onNavigate={() => setOpen(false)} className="w-full border-r-0" />
            <Dialog.Close asChild>
              <IconButton
                icon={X}
                label="Close navigation"
                size="sm"
                tooltip={false}
                className="absolute right-2 top-2.5 z-10 text-sidebar-foreground hover:bg-sidebar-accent"
              />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <img src="/favicon.svg" alt="" className="size-5 shrink-0" />
      <span className="truncate text-[0.9375rem] font-semibold leading-5">{title}</span>
    </div>
  );
}

/**
 * The content column. It stays mounted across routes and the router only
 * resets the window's scroll, so a sideways scroll left over from one page
 * would open the next page scrolled past its heading. Reset it whenever the
 * path changes.
 */
function ContentColumn({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // biome-ignore lint/correctness/useExhaustiveDependencies: the reset is keyed on the path on purpose
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = 0;
  }, [pathname]);
  return (
    <div
      ref={ref}
      data-testid="shell-content"
      className="flex min-h-0 min-w-0 flex-1 flex-col max-nav:overflow-x-auto"
    >
      {children}
    </div>
  );
}
