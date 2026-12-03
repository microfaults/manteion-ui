// Vitest setup — extend here as tests demand.
// Not importing jest-dom matchers yet (no test currently needs toBeInTheDocument).

// Radix Select uses pointer capture and scrolls the chosen option into view;
// jsdom implements neither, and clicking a trigger would throw without them.
if (typeof Element !== "undefined") {
  const proto = Element.prototype as Element & {
    hasPointerCapture?: (id: number) => boolean;
    setPointerCapture?: (id: number) => void;
    releasePointerCapture?: (id: number) => void;
    scrollIntoView?: () => void;
  };
  if (!proto.hasPointerCapture) proto.hasPointerCapture = () => false;
  if (!proto.setPointerCapture) proto.setPointerCapture = () => {};
  if (!proto.releasePointerCapture) proto.releasePointerCapture = () => {};
  if (!proto.scrollIntoView) proto.scrollIntoView = () => {};
}

// The router restores scroll after each navigation; jsdom's window.scrollTo
// only logs "Not implemented".
if (typeof window !== "undefined") {
  window.scrollTo = () => {};
}

// The mock engine keeps the completed sample run in sessionStorage for the
// browser session. Clear it before every test, so a test that completes the
// sample cannot make the next fresh engine import restore it.
import { beforeEach } from "vitest";

beforeEach(() => {
  try {
    sessionStorage.clear();
  } catch {
    // No storage in this environment.
  }
});
