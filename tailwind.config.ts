import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

// Every value lives in src/globals.css as a CSS variable (the Manteion design
// system's tokens); this file only maps them to Tailwind keys. When you add a
// non-colour key here, add it to the tailwind-merge config in src/lib/utils.ts
// too, or cn() will drop it next to a colour class.

// Colours go through token() so /NN opacity modifiers compile: with a bare
// var(--x) Tailwind 3.4 drops every modifier class without a warning. Use
// modifiers on decorative fills only; tints are the *-muted tokens and text
// never takes opacity.
// Tailwind 3.4 calls colour functions with { opacityValue }; its Config type
// only models strings, hence the cast.
const token = (name: string) =>
  (({ opacityValue }: { opacityValue?: string }) =>
    opacityValue === undefined || opacityValue === "1"
      ? `var(--${name})`
      : `color-mix(in oklch, var(--${name}) calc(${opacityValue} * 100%), transparent)`) as unknown as string;

const scale = (hue: string, tones: readonly number[]) =>
  Object.fromEntries(tones.map((tone) => [tone, token(`${hue}-${tone}`)]));

const GRAY_TONES = [
  13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 92, 94,
  96, 97, 98, 99, 100,
] as const;
const HUE_TONES = [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 97] as const;

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    // Set, not extended: Tailwind's default palette goes (its blue-50 would
    // mean something else here).
    colors: {
      transparent: colors.transparent,
      current: colors.current,
      white: colors.white,
      black: colors.black,

      background: token("background"),
      foreground: token("foreground"),
      card: { DEFAULT: token("card"), foreground: token("card-foreground") },
      popover: { DEFAULT: token("popover"), foreground: token("popover-foreground") },
      primary: {
        DEFAULT: token("primary"),
        foreground: token("primary-foreground"),
        muted: token("primary-muted"),
        hover: token("primary-hover"),
        active: token("primary-active"),
      },
      secondary: { DEFAULT: token("secondary"), foreground: token("secondary-foreground") },
      muted: { DEFAULT: token("muted"), foreground: token("muted-foreground") },
      accent: { DEFAULT: token("accent"), foreground: token("accent-foreground") },
      destructive: {
        DEFAULT: token("destructive"),
        foreground: token("destructive-foreground"),
        muted: token("destructive-muted"),
        hover: token("destructive-hover"),
        active: token("destructive-active"),
      },
      border: { DEFAULT: token("border"), strong: token("border-strong") },
      input: token("input"),
      ring: token("ring"),
      backdrop: token("backdrop"),

      sidebar: {
        DEFAULT: token("sidebar"),
        foreground: token("sidebar-foreground"),
        primary: token("sidebar-primary"),
        accent: token("sidebar-accent"),
        border: token("sidebar-border"),
        muted: token("sidebar-muted"),
      },

      status: {
        healthy: token("status-healthy"),
        degraded: token("status-degraded"),
        down: token("status-down"),
        unknown: token("status-unknown"),
        "healthy-muted": token("status-healthy-muted"),
        "degraded-muted": token("status-degraded-muted"),
        "down-muted": token("status-down-muted"),
        "unknown-muted": token("status-unknown-muted"),
      },

      phase: {
        baseline: token("phase-baseline"),
        isolation: token("phase-isolation"),
        combined: token("phase-combined"),
        failed: token("phase-failed"),
        pending: token("phase-pending"),
      },

      chart: {
        1: token("chart-1"),
        2: token("chart-2"),
        3: token("chart-3"),
        4: token("chart-4"),
        5: token("chart-5"),
        6: token("chart-6"),
        grid: token("chart-grid"),
      },
      latency: {
        good: token("latency-good"),
        warn: token("latency-warn"),
        bad: token("latency-bad"),
      },
      surface: {
        app: token("surface-app"),
        card: token("surface-card"),
        raised: token("surface-raised"),
        sunken: token("surface-sunken"),
      },
      // Identifiers and values in mono.
      mono: token("text-mono"),

      // Primitives. Components use the semantic tokens above.
      gray: scale("gray", GRAY_TONES),
      blue: scale("blue", HUE_TONES),
      red: scale("red", HUE_TONES),
      green: scale("green", HUE_TONES),
      amber: scale("amber", HUE_TONES),
      purple: scale("purple", HUE_TONES),
      teal: scale("teal", HUE_TONES),
    },
    extend: {
      borderRadius: {
        sm: "4px",
        md: "6px",
        lg: "8px",
        xl: "12px",
        full: "9999px",
      },
      fontFamily: {
        sans: "var(--font-sans)",
        mono: "var(--font-mono)",
      },
      // The eight type styles. Pair mono-value and mono-label with font-mono,
      // and mono-label with uppercase.
      fontSize: {
        display: ["2rem", { lineHeight: "2.5rem", fontWeight: "600", letterSpacing: "-0.02em" }],
        title: ["1.25rem", { lineHeight: "1.75rem", fontWeight: "600", letterSpacing: "-0.01em" }],
        heading: ["1rem", { lineHeight: "1.5rem", fontWeight: "600", letterSpacing: "-0.005em" }],
        body: ["0.875rem", { lineHeight: "1.25rem", fontWeight: "400", letterSpacing: "0" }],
        label: ["0.875rem", { lineHeight: "1.25rem", fontWeight: "500", letterSpacing: "0" }],
        small: ["0.75rem", { lineHeight: "1rem", fontWeight: "400", letterSpacing: "0" }],
        "mono-value": [
          "0.8125rem",
          { lineHeight: "1.25rem", fontWeight: "400", letterSpacing: "0" },
        ],
        "mono-label": [
          "0.6875rem",
          { lineHeight: "1rem", fontWeight: "500", letterSpacing: "0.08em" },
        ],
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        popover: "var(--shadow-popover)",
        edge: "var(--edge-highlight)",
      },
      zIndex: {
        base: "var(--z-base)",
        sticky: "var(--z-sticky)",
        header: "var(--z-header)",
        drawer: "var(--z-drawer)",
        overlay: "var(--z-overlay)",
        dialog: "var(--z-dialog)",
        popover: "var(--z-popover)",
        toast: "var(--z-toast)",
        tooltip: "var(--z-tooltip)",
      },
      transitionDuration: {
        fast: "var(--duration-fast)",
        base: "var(--duration-base)",
        slow: "var(--duration-slow)",
      },
      transitionTimingFunction: {
        standard: "var(--ease-standard)",
        out: "var(--ease-out)",
        in: "var(--ease-in)",
      },
      spacing: {
        "control-sm": "var(--control-sm)",
        "control-md": "var(--control-md)",
        "control-lg": "var(--control-lg)",
        target: "var(--target-min)",
        "target-touch": "var(--target-touch)",
        row: "var(--row-height)",
        "row-compact": "var(--row-height-compact)",
        sidebar: "var(--sidebar-width)",
        rail: "var(--sidebar-rail-width)",
        topbar: "var(--topbar-height)",
        panel: "var(--detail-panel-width)",
      },
      // Skeleton's shimmer; no faster than the pulse (Skeleton README).
      keyframes: {
        shimmer: { to: { transform: "translateX(100%)" } },
      },
      animation: {
        shimmer: "shimmer var(--duration-pulse) var(--ease-standard) infinite",
      },
      // Beside the defaults, so sm: and lg: keep their meaning.
      screens: {
        nav: "900px",
        split: "1200px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
