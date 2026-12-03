/**
 * The layout breakpoints, as the tokens name them (`--bp-nav`, `--bp-split` in
 * globals.css, and the Tailwind screens `nav` and `split`), for the places
 * where JS decides the layout: the shell's drawer and ListDetail's mode.
 */
import { useCallback, useSyncExternalStore } from "react";

/** Below this the sidebar becomes a drawer and a detail panel goes full screen. */
export const BP_NAV = 900;
/** From this up a detail panel sits beside its list. */
export const BP_SPLIT = 1200;

function query(px: number): MediaQueryList | null {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return null;
  return window.matchMedia(`(min-width: ${px}px)`);
}

/** True while the viewport is at least `px` wide. Without matchMedia (jsdom,
 *  old browsers) it answers true, the desktop layout. */
export function useMinWidth(px: number): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = query(px);
      if (!mql) return () => {};
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [px],
  );
  const read = () => query(px)?.matches ?? true;
  return useSyncExternalStore(subscribe, read, () => true);
}
