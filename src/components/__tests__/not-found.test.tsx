import { ErrorPage } from "@/components/error-page";
import { NotFound } from "@/components/not-found";
import { renderWithRouter } from "@/test-utils/render-with-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

describe("NotFound", () => {
  it("says the page does not exist and links to the dashboard", async () => {
    renderWithRouter(<NotFound />, "/no/such/page");
    expect(await screen.findByText("This page does not exist.")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Page not found");
    expect(document.title).toBe("Page not found · Manteion");
    expect(screen.getByRole("link", { name: /dashboard/i }).getAttribute("href")).toBe(
      "/dashboard",
    );
  });
});

describe("ErrorPage", () => {
  it("shows the error message in mono and retries through reset", () => {
    const reset = vi.fn();
    render(<ErrorPage error={new Error("fixture exploded")} reset={reset} />);
    expect(screen.getByText("This page could not be shown.")).toBeTruthy();
    const message = screen.getByText("fixture exploded");
    expect(message.className).toContain("font-mono");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("shows a neutral line, never a stack, for a non-Error value", () => {
    const { container } = render(<ErrorPage error={{ stack: "at secret.ts:1" }} />);
    expect(screen.getByText("This page could not be shown.")).toBeTruthy();
    expect(container.textContent).not.toContain("secret.ts");
  });

  it("does not render the stack of an Error", () => {
    const err = new Error("boom");
    err.stack = "Error: boom\n    at hidden-frame.ts:10";
    const { container } = render(<ErrorPage error={err} />);
    expect(screen.getByText("boom")).toBeTruthy();
    expect(container.textContent).not.toContain("hidden-frame.ts");
  });

  it("has the page header every page has: crumbs, the only h1 and the document title", async () => {
    renderWithRouter(<ErrorPage error={new Error("boom")} />, "/rules");
    const h1 = await screen.findByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("Something went wrong");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" }).textContent).toContain(
      "online-boutique",
    );
    expect(document.title).toBe("Something went wrong · Manteion");
  });
});
