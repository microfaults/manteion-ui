/** Test helper: a `window.matchMedia` that answers `(min-width: Npx)` queries
 *  for a viewport `width` px wide. Returns a function that restores the old one. */
export function mockViewport(width: number): () => void {
  const had = Object.prototype.hasOwnProperty.call(window, "matchMedia");
  const previous = window.matchMedia;
  const matchMedia = (q: string): MediaQueryList => {
    const m = /min-width:\s*(\d+)px/.exec(q);
    const matches = m ? width >= Number(m[1]) : false;
    return {
      matches,
      media: q,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    } as MediaQueryList;
  };
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: matchMedia,
  });
  return () => {
    if (had) {
      Object.defineProperty(window, "matchMedia", {
        configurable: true,
        writable: true,
        value: previous,
      });
    } else {
      // biome-ignore lint/performance/noDelete: restore jsdom's missing matchMedia
      delete (window as { matchMedia?: unknown }).matchMedia;
    }
  };
}
