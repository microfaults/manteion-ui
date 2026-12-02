import { CircleCheck, CircleDashed, CircleX, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

export type StatusTone = "healthy" | "degraded" | "down" | "unknown";

// The design system's status glyphs (README, Status): a status never rests on
// colour alone, so its glyph sits beside its word.
const GLYPHS = {
  healthy: CircleCheck,
  degraded: TriangleAlert,
  down: CircleX,
  unknown: CircleDashed,
} as const;

/** The 12px glyph of a status. Decorative: the word next to it is the label. */
export function StatusGlyph({ tone, className }: { tone: StatusTone; className?: string }) {
  const Glyph = GLYPHS[tone];
  return <Glyph aria-hidden="true" className={cn("size-3 shrink-0", className)} />;
}
