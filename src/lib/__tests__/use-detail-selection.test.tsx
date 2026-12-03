import { useDetailSelection, validateDetailSearch } from "@/lib/use-detail-selection";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

let api: ReturnType<typeof useDetailSelection>;

function Probe() {
  api = useDetailSelection();
  return <p data-testid="selected">{api.selected ?? "none"}</p>;
}

describe("validateDetailSearch", () => {
  it("keeps a non-empty string and drops anything else", () => {
    expect(validateDetailSearch({ selected: "rule-014" })).toEqual({ selected: "rule-014" });
    expect(validateDetailSearch({ selected: "" })).toEqual({});
    expect(validateDetailSearch({ selected: 14 })).toEqual({});
    expect(validateDetailSearch({})).toEqual({});
  });
});

describe("useDetailSelection", () => {
  it("reads the open item from the URL (a reload or a shared link)", async () => {
    renderWithRouter(<Probe />, "/?selected=rule-014");
    expect((await screen.findByTestId("selected")).textContent).toBe("rule-014");
  });

  it("keeps the other search params when it selects", async () => {
    const { router } = renderWithRouter(<Probe />, "/?sort=name");
    await screen.findByTestId("selected");
    await act(async () => api.select("r2"));
    expect(router.state.location.search).toMatchObject({ sort: "name", selected: "r2" });
    expect(screen.getByTestId("selected").textContent).toBe("r2");
  });

  it("removes the param on close", async () => {
    const { router } = renderWithRouter(<Probe />, "/?selected=r2");
    await screen.findByTestId("selected");
    await act(async () => api.select(null));
    expect(router.state.location.href).not.toContain("selected");
    expect(screen.getByTestId("selected").textContent).toBe("none");
  });

  it("pushes a history entry, so Back closes the panel", async () => {
    const { router } = renderWithRouter(<Probe />, "/");
    await screen.findByTestId("selected");
    await act(async () => api.select("r2"));
    expect(screen.getByTestId("selected").textContent).toBe("r2");
    await act(async () => router.history.back());
    await screen.findByText("none");
  });

  it("replaces the entry when asked (after a save or a delete)", async () => {
    const { router } = renderWithRouter(<Probe />, "/?sort=name");
    await screen.findByTestId("selected");
    await act(async () => api.select("new"));
    await act(async () => api.select("r9", { replace: true }));
    expect(screen.getByTestId("selected").textContent).toBe("r9");
    await act(async () => router.history.back());
    await screen.findByText("none");
    expect(router.state.location.search).toEqual({ sort: "name" });
  });
});
