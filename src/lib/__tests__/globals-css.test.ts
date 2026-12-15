/// <reference types="node" />
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Vitest stubs CSS imports, ?raw included, so read the file itself.
const css = readFileSync(path.resolve(import.meta.dirname, "../../globals.css"), "utf8");

// src/globals.css holds the design system's tokens and base layer. These
// checks pin what the port must keep and what it must leave out.
describe("globals.css", () => {
  it("keeps dark as the default theme and the light values beside it", () => {
    expect(css).toMatch(/:root,\s*\[data-theme="dark"\]\s*\{/);
    expect(css).toContain('[data-theme="light"]');
    expect(css).toContain("--primary: var(--blue-65)");
    expect(css).toContain("--primary: var(--blue-50)");
  });

  it("drops the --text-body and --text-muted colour aliases", () => {
    expect(css).not.toMatch(/--text-(body|muted)\s*:/);
  });

  it("imports no fonts and sets no global link rule", () => {
    expect(css).not.toContain("@import");
    expect(css).not.toMatch(/(^|[\s}])a(:hover)?\s*\{/);
  });

  it("leaves out the snapshot's type classes", () => {
    expect(css).not.toContain(".display {");
    expect(css).not.toContain(".label {");
  });

  it("keeps tabular figures off the body and on mono values", () => {
    // Inter's tnum also widens the hyphen ("faults-lab", "2026-08-25"), so
    // the body sets no numeric variant; digits that must align opt in.
    const body = css.match(/^\s*body\s*\{([^}]*)\}/m);
    expect(body).not.toBeNull();
    expect(body?.[1]).toContain("font: var(--type-body)");
    expect(body?.[1]).not.toContain("font-variant-numeric");
    expect(css.match(/font-variant-numeric/g)).toHaveLength(1);
    expect(css).toMatch(/\.mono-label\s*\{[^}]*font-variant-numeric: tabular-nums/);
  });

  it("sets body type from the --type-body shorthand and keeps full-height roots", () => {
    // Biome formats the shorthand as "0.875rem / 1.25rem".
    expect(css).toMatch(/--type-body: 400 0\.875rem\s*\/\s*1\.25rem var\(--font-sans\)/);
    expect(css).toMatch(/html,\s*body,\s*#root\s*\{\s*height: 100%;/);
  });

  it("puts the tokens in the base layer, ahead of the reduced-motion override", () => {
    expect(css.indexOf("@layer base")).toBeGreaterThan(-1);
    expect(css.indexOf("@layer base")).toBeLessThan(css.indexOf("--background: var(--gray-15)"));
    expect(css.indexOf("--duration-base: 150ms")).toBeLessThan(css.indexOf("--duration-base: 0ms"));
  });
});
