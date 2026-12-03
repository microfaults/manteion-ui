import { useElementWidth } from "@/lib/use-element-width";
import { act, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Callback = (entries: { contentRect: { width: number } }[]) => void;

const observers: StubObserver[] = [];

class StubObserver {
  callback: Callback;
  nodes: Element[] = [];
  disconnected = false;
  constructor(callback: Callback) {
    this.callback = callback;
    observers.push(this);
  }
  observe(node: Element) {
    this.nodes.push(node);
  }
  disconnect() {
    this.disconnected = true;
  }
  fire(width: number) {
    this.callback([{ contentRect: { width } }]);
  }
}

function Probe({ late = false }: { late?: boolean }) {
  const [ref, width] = useElementWidth();
  const [shown, setShown] = useState(!late);
  return (
    <div>
      <output>{width}</output>
      <button type="button" onClick={() => setShown(true)}>
        show
      </button>
      {shown ? <div ref={ref} data-testid="node" /> : null}
    </div>
  );
}

describe("useElementWidth", () => {
  const original = window.ResizeObserver;
  beforeEach(() => {
    observers.length = 0;
    window.ResizeObserver = StubObserver as unknown as typeof ResizeObserver;
  });
  afterEach(() => {
    window.ResizeObserver = original;
    vi.restoreAllMocks();
  });

  it("reports the observed width", () => {
    render(<Probe />);
    expect(screen.getByRole("status").textContent).toBe("0");
    act(() => observers[0]?.fire(412.4));
    expect(screen.getByRole("status").textContent).toBe("412");
  });

  it("observes a node that mounts on a later render", () => {
    render(<Probe late />);
    expect(observers).toHaveLength(0);
    act(() => screen.getByRole("button").click());
    expect(observers[0]?.nodes[0]).toBe(screen.getByTestId("node"));
    act(() => observers[0]?.fire(300));
    expect(screen.getByRole("status").textContent).toBe("300");
  });

  it("disconnects on unmount", () => {
    const { unmount } = render(<Probe />);
    unmount();
    expect(observers[0]?.disconnected).toBe(true);
  });

  it("stays at 0 without ResizeObserver", () => {
    // @ts-expect-error: removing the API the hook depends on
    window.ResizeObserver = undefined;
    render(<Probe />);
    expect(screen.getByRole("status").textContent).toBe("0");
  });
});
