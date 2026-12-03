import { cva } from "class-variance-authority";

/** The editor's fields; DetailPanel's body scrolls and pads them. */
export const fieldStack = cva("space-y-4");

/** The footer: issues, the save error, then Delete | Test push, Save. */
export const panelFooter = cva("flex w-full flex-col gap-2");
export const panelFooterRow = cva("flex items-center justify-between");
export const panelFooterRight = cva("flex items-center gap-2");
