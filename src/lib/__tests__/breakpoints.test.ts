/// <reference types="node" />
import { readFileSync } from "node:fs";
import path from "node:path";
import { BP_NAV, BP_SPLIT, useMinWidth } from "@/lib/breakpoints";
import { mockViewport } from "@/test-utils/viewport";
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

// Vitest stubs CSS imports, ?raw included, so read the files themselves.
const root = path.resolve(import.meta.dirname, "../../..");
const css = readFileSync(path.join(root, "src/globals.css"), "utf8");
const tailwind = readFileSync(path.join(root, "tailwind.config.ts"), "utf8");

let restore: (() => void) | null = null;
afterEach(() => {
  restore?.();
  restore = null;
});

describe("breakpoints", () => {
  it("match the tokens and the Tailwind screens", () => {
    expect(css).toContain(`--bp-nav: ${BP_NAV}px`);
    expect(css).toContain(`--bp-split: ${BP_SPLIT}px`);
    expect(tailwind).toMatch(new RegExp(`nav:\\s*"${BP_NAV}px"`));
    expect(tailwind).toMatch(new RegExp(`split:\\s*"${BP_SPLIT}px"`));
  });

  it("answers true without matchMedia, the desktop layout", () => {
    expect(typeof window.matchMedia).not.toBe("function");
    const { result } = renderHook(() => useMinWidth(BP_NAV));
    expect(result.current).toBe(true);
  });

  it("reads the viewport through matchMedia", () => {
    restore = mockViewport(390);
    expect(renderHook(() => useMinWidth(BP_NAV)).result.current).toBe(false);
    restore();
    restore = mockViewport(1440);
    expect(renderHook(() => useMinWidth(BP_SPLIT)).result.current).toBe(true);
    restore();
    restore = mockViewport(1000);
    expect(renderHook(() => useMinWidth(BP_NAV)).result.current).toBe(true);
    expect(renderHook(() => useMinWidth(BP_SPLIT)).result.current).toBe(false);
  });
});
