/**
 * The page title, in two places: the document title (`<title> · Manteion`)
 * and the narrow app bar, which reads it through PageTitleContext.
 */
import { createContext, useContext, useEffect } from "react";

export const BRAND = "Manteion";

/** The shell's setter for the app bar's title; null when no page header is mounted. */
export const PageTitleContext = createContext<(title: string | null) => void>(() => {});

export function usePageTitle(title: string): void {
  const report = useContext(PageTitleContext);
  useEffect(() => {
    document.title = `${title} · ${BRAND}`;
    report(title);
    return () => {
      document.title = BRAND;
      report(null);
    };
  }, [title, report]);
}
