import { describe, expect, it } from "vitest";

// Component code uses the design system's semantic tokens only. Tailwind's
// default palette is gone from tailwind.config.ts, and the primitive scales
// that replace it (gray-15, blue-65, …) are not for components either.
const sources = import.meta.glob<string>(["/src/**/*.{ts,tsx}", "!**/__tests__/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const PALETTE_CLASS =
  /\b(bg|text|border|ring|fill|stroke|from|via|to|outline|divide|placeholder|shadow|decoration|accent|caret)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]/;

describe("design tokens in source", () => {
  it("finds the sources", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50);
  });

  it("uses no palette or primitive colour class", () => {
    const offenders = Object.entries(sources)
      .filter(([, text]) => PALETTE_CLASS.test(text))
      .map(([file]) => file);
    expect(offenders).toEqual([]);
  });
});
