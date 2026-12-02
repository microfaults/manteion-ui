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

// Text never takes opacity: a dimmed text colour drops below AA. Size keys
// with a line-height modifier (text-xs/5) are not colours.
const SIZE_KEYS = new Set([
  "xs",
  "sm",
  "base",
  "lg",
  "xl",
  "2xl",
  "3xl",
  "4xl",
  "5xl",
  "6xl",
  "7xl",
  "8xl",
  "9xl",
  "display",
  "title",
  "heading",
  "body",
  "label",
  "small",
  "mono-value",
  "mono-label",
]);

describe("text colour opacity", () => {
  it("no text or placeholder colour carries an opacity modifier", () => {
    const hits: string[] = [];
    for (const [file, text] of Object.entries(sources)) {
      for (const m of text.matchAll(/\b(?:text|placeholder)-([a-z0-9-]+)\/\d{1,3}\b/g)) {
        if (!SIZE_KEYS.has(m[1] ?? "")) hits.push(`${file}: ${m[0]}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
