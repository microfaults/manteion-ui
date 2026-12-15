import { cva } from "class-variance-authority";

/** The page header's "New rule" button. Long, structural, single-use but worth naming. */
export const newRuleButton = cva(
  "inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground shadow hover:bg-primary-hover active:bg-primary-active",
);
