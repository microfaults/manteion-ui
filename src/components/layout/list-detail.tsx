/**
 * ListDetail: a list with one open item beside it, over it or in its place.
 * From 1200px the panel sits beside the list (split), from 900px it slides
 * over the list's right side (overlay), and below 900px it fills the area
 * under the page header (full). The list and the panel scroll on their own.
 *
 * The open item lives in the page's URL; this component only lays it out,
 * closes it on Escape and moves focus: into the panel when a row opens it,
 * back to that row (or whatever opened it) when it closes.
 */
import { IconButton } from "@/components/ui/button";
import { BP_NAV, BP_SPLIT, useMinWidth } from "@/lib/breakpoints";
import { cn } from "@/lib/utils";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, X } from "lucide-react";
import {
  type ReactNode,
  type Ref,
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";

export type ListDetailMode = "split" | "overlay" | "full";

const ModeContext = createContext<ListDetailMode>("split");

interface ListDetailProps {
  list: ReactNode;
  /** Rendered only while `open`; usually a DetailPanel. */
  panel: ReactNode;
  open: boolean;
  onClose: () => void;
  /** The open item's id. On close, focus goes to the list element whose
   *  `data-row-id` equals it. */
  activeId?: string | null;
  /** `auto` follows the viewport. */
  mode?: ListDetailMode | "auto";
  className?: string;
}

function useResolvedMode(mode: ListDetailMode | "auto"): ListDetailMode {
  const split = useMinWidth(BP_SPLIT);
  const nav = useMinWidth(BP_NAV);
  if (mode !== "auto") return mode;
  return split ? "split" : nav ? "overlay" : "full";
}

function rowById(root: HTMLElement | null, id: string | null | undefined): HTMLElement | null {
  if (!root || !id) return null;
  // jsdom has no CSS.escape, so match the attribute by hand.
  for (const el of root.querySelectorAll<HTMLElement>("[data-row-id]")) {
    if (el.dataset.rowId === id) return el;
  }
  return null;
}

export function ListDetail({
  list,
  panel,
  open,
  onClose,
  activeId,
  mode = "auto",
  className,
}: ListDetailProps) {
  const resolved = useResolvedMode(mode);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const lastIdRef = useRef(activeId);
  const wasOpen = useRef(open);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  if (open && activeId) lastIdRef.current = activeId;

  // Layout effect: the opener must be read before Radix's own focus effects run.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on open and close only
  useLayoutEffect(() => {
    const active = document.activeElement as HTMLElement | null;
    if (open && !wasOpen.current) {
      const outside = active && active !== document.body && !panelRef.current?.contains(active);
      openerRef.current = outside ? active : null;
      // On a fresh load with an item in the URL nothing had focus; leave it.
      if (outside && resolved !== "full") panelRef.current?.focus({ preventScroll: true });
    } else if (!open && wasOpen.current) {
      if (!active || active === document.body) {
        const row = rowById(listRef.current, lastIdRef.current);
        const opener = openerRef.current?.isConnected ? openerRef.current : null;
        (row ?? opener)?.focus({ preventScroll: true });
      }
      openerRef.current = null;
    }
    wasOpen.current = open;
  }, [open]);

  // Split mode is plain layout, so Escape is handled here. A Radix layer
  // inside (a Select list, a confirm dialog, a tooltip) marks the Escape it
  // consumes, and that one closes first.
  useEffect(() => {
    if (!open || resolved !== "split") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
      onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, resolved]);

  const content = (
    <ModeContext.Provider value={resolved}>
      <Dialog.Title className="sr-only">Details</Dialog.Title>
      {panel}
    </ModeContext.Provider>
  );

  return (
    <div className={cn("relative flex min-h-0 min-w-0 flex-1 overflow-hidden", className)}>
      <div
        ref={listRef}
        data-slot="list"
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto px-6 py-4"
      >
        {list}
      </div>
      {open && resolved === "split" ? (
        <section
          ref={panelRef}
          aria-label="Details"
          tabIndex={-1}
          className="flex min-h-0 w-panel min-w-[400px] max-w-[40%] shrink-0 flex-col border-l border-border bg-card outline-none"
        >
          <ModeContext.Provider value={resolved}>{panel}</ModeContext.Provider>
        </section>
      ) : null}
      {open && resolved !== "split" ? (
        <Dialog.Root
          open
          modal={resolved === "full"}
          onOpenChange={(o) => {
            if (!o) onCloseRef.current();
          }}
        >
          <Dialog.Content
            ref={panelRef as Ref<HTMLDivElement>}
            aria-describedby={undefined}
            aria-modal={resolved === "full" ? "true" : undefined}
            tabIndex={-1}
            onOpenAutoFocus={resolved === "overlay" ? (e) => e.preventDefault() : undefined}
            onCloseAutoFocus={(e) => e.preventDefault()}
            // Clicking or focusing the list keeps the panel open.
            onInteractOutside={(e) => e.preventDefault()}
            className={
              resolved === "overlay"
                ? "absolute inset-y-0 right-0 z-drawer flex w-panel max-w-[calc(100%-48px)] flex-col border-l border-border bg-card shadow-lg outline-none animate-in fade-in-0 slide-in-from-right-6 duration-slow ease-out"
                : "absolute inset-0 z-drawer flex flex-col bg-card outline-none animate-in fade-in-0 duration-base ease-out"
            }
          >
            {content}
          </Dialog.Content>
        </Dialog.Root>
      ) : null}
    </div>
  );
}

interface DetailPanelProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Beside the close button, e.g. an Enabled switch or a badge. */
  actions?: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  /** The list's name. Full screen, a "Back to {back}" button replaces Close. */
  back?: string;
  closeLabel?: string;
  children?: ReactNode;
  className?: string;
}

export function DetailPanel({
  title,
  subtitle,
  actions,
  onClose,
  footer,
  back,
  closeLabel = "Close panel",
  children,
  className,
}: DetailPanelProps) {
  const mode = useContext(ModeContext);
  const showBack = mode === "full" && back !== undefined;
  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div
        className={cn(
          "flex shrink-0 items-start gap-2 border-b border-border py-3 pl-5 pr-3",
          mode === "full" && "pl-2",
        )}
      >
        {showBack ? (
          <IconButton
            icon={ArrowLeft}
            label={`Back to ${back}`}
            size="sm"
            tooltip={false}
            onClick={onClose}
          />
        ) : null}
        <div className="grid min-w-0 flex-1 gap-0.5 pt-0.5">
          <h2 className="truncate text-heading text-foreground">{title}</h2>
          {subtitle ? (
            <p className="truncate font-mono text-[0.75rem] leading-4 text-muted-foreground">
              {subtitle}
            </p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
        {showBack ? null : (
          <IconButton
            icon={X}
            label={closeLabel}
            size="sm"
            shortcut="Esc"
            tooltipSide="left"
            onClick={onClose}
          />
        )}
      </div>
      <div data-slot="panel-body" className="min-h-0 flex-1 overflow-auto p-5">
        {children}
      </div>
      {footer ? (
        <div className="flex shrink-0 justify-end gap-2 border-t border-border px-5 py-3">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
