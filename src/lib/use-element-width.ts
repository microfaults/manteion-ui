/**
 * Width of an element, kept current with a ResizeObserver. Returns a callback
 * ref rather than reading a ref object, so a node that mounts after the first
 * render (a chart that appears once its data has loaded) is still observed.
 * The width is 0 until measured, or where ResizeObserver does not exist;
 * callers fall back to a reference width.
 */
import { useCallback, useEffect, useRef, useState } from "react";

export function useElementWidth<T extends Element = HTMLDivElement>(): [
  ref: (node: T | null) => void,
  width: number,
] {
  const [width, setWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);

  const ref = useCallback((node: T | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!node || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setWidth(Math.round(entry.contentRect.width));
    });
    ro.observe(node);
    observer.current = ro;
  }, []);

  useEffect(
    () => () => {
      observer.current?.disconnect();
      observer.current = null;
    },
    [],
  );

  return [ref, width];
}
