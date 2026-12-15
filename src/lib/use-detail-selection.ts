/**
 * The open item of a list-and-detail page lives in the `selected` search
 * param, so a reload or a shared link reopens it and the browser's Back
 * closes it.
 */
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";

export interface DetailSearch {
  selected?: string;
}

/** The draft of a new item. Server ids never equal it. */
export const NEW_ITEM = "new";

/** Route `validateSearch`: keeps a non-empty string `selected`, drops anything else. */
export function validateDetailSearch(search: Record<string, unknown>): DetailSearch {
  const selected = search.selected;
  return typeof selected === "string" && selected !== "" ? { selected } : {};
}

export function useDetailSelection(): {
  selected: string | null;
  select: (id: string | null, options?: { replace?: boolean }) => void;
} {
  const search = useSearch({ strict: false }) as { selected?: unknown };
  const navigate = useNavigate();
  const selected =
    typeof search.selected === "string" && search.selected !== "" ? search.selected : null;
  const select = useCallback(
    (id: string | null, options?: { replace?: boolean }) => {
      navigate({
        to: ".",
        // Other params (sort, filter) stay as they are.
        // An undefined param is left out of the URL.
        search: ((prev: Record<string, unknown>) => ({
          ...prev,
          selected: id ?? undefined,
        })) as never,
        replace: options?.replace,
      });
    },
    [navigate],
  );
  return { selected, select };
}
