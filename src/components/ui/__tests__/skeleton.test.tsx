import { Skeleton } from "@/components/ui/skeleton";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("Skeleton", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is hidden from assistive tech and shimmers", () => {
    const { container } = render(<Skeleton width={120} />);
    const bar = container.firstChild as HTMLElement;
    expect(bar.getAttribute("aria-hidden")).toBe("true");
    expect(bar.className).toContain("after:animate-shimmer");
    expect(bar.style.width).toBe("120px");
    expect(bar.style.height).toBe("12px");
  });

  it("renders lines with the last at 60%", () => {
    const { container } = render(<Skeleton lines={3} />);
    const wrap = container.firstChild as HTMLElement;
    expect(wrap.getAttribute("aria-hidden")).toBe("true");
    const bars = Array.from(wrap.children) as HTMLElement[];
    expect(bars).toHaveLength(3);
    expect(bars[0]?.style.width).toBe("100%");
    expect(bars[2]?.style.width).toBe("60%");
  });

  it("rounds circles fully", () => {
    const { container } = render(<Skeleton circle width={24} height={24} />);
    expect((container.firstChild as HTMLElement).className).toContain("rounded-full");
  });

  it("stays invisible for 300 ms, keeping its space", () => {
    const { container } = render(<Skeleton />);
    const bar = container.firstChild as HTMLElement;
    expect(bar.className).toContain("invisible");
    act(() => vi.advanceTimersByTime(299));
    expect(bar.className).toContain("invisible");
    act(() => vi.advanceTimersByTime(1));
    expect(bar.className).not.toContain("invisible");
  });

  it("shows at once with no delay", () => {
    const { container } = render(<Skeleton delay={0} />);
    expect((container.firstChild as HTMLElement).className).not.toContain("invisible");
  });
});
