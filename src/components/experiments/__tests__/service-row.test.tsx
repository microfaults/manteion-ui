import { ServiceRow } from "@/components/experiments/service-row";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

describe("ServiceRow", () => {
  it("reads the status word, visually hidden, before the full mono name", () => {
    const { container } = render(
      <ServiceRow name="productcatalogservice" status="degraded" hint="7 req/s" />,
    );
    const word = screen.getByText("Degraded");
    expect(word.className).toContain("sr-only");
    const name = screen.getByText("productcatalogservice");
    expect(name.className).toContain("font-mono");
    expect(name.className).not.toContain("truncate");
    expect(name.textContent).toBe("productcatalogservice");
    // The word comes before the name in reading order.
    expect(word.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("7 req/s")).toBeTruthy();
    expect(container.querySelector("button")).toBeNull();
  });

  it("is a button when clickable, with aria-current when selected", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<ServiceRow name="cartservice" status="healthy" selected onClick={onClick} />);
    const row = screen.getByRole("button", { name: /Healthy\s*cartservice/ });
    expect(row.getAttribute("aria-current")).toBe("true");
    expect(row.className).toContain("bg-primary-muted");
    await user.click(row);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("has no aria-current when not selected", () => {
    render(<ServiceRow name="cartservice" onClick={() => {}} />);
    expect(screen.getByRole("button").getAttribute("aria-current")).toBeNull();
    expect(screen.getByText("Unknown").className).toContain("sr-only");
  });
});

describe("ServiceRow containment", () => {
  it("positions its root, so the hidden status word stays inside the row", () => {
    const { container } = render(<ServiceRow name="cartservice" status="down" />);
    expect((container.firstElementChild as HTMLElement).className.split(" ")).toContain("relative");
  });
});
