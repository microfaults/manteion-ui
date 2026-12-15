import { Check, CircleX, Copy } from "lucide-react";
import * as React from "react";

import { Button, IconButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** How long the check stays after a copy (CopyButton README: 1.6s). */
const COPIED_MS = 1600;

type CopyState = "idle" | "copied" | "failed";

export interface CopyButtonProps {
  /** What goes on the clipboard, in full. */
  value: string;
  /** Say what it copies: "Copy run id", "Copy command". */
  label?: string;
  copiedLabel?: string;
  /** A labelled button instead of an icon button. */
  showLabel?: boolean;
  size?: "xs" | "sm" | "md";
  variant?: "ghost" | "outline" | "secondary";
  className?: string;
}

/** Copies a value and confirms in place: the glyph turns into a check and a
 *  polite live region says "Copied". Focus stays on the button. */
function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  showLabel = false,
  size = "xs",
  variant = "ghost",
  className,
}: CopyButtonProps) {
  const [state, setState] = React.useState<CopyState>("idle");
  const [announcement, setAnnouncement] = React.useState("");
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
      setAnnouncement(copiedLabel);
      timer.current = setTimeout(() => {
        setState("idle");
        setAnnouncement("");
      }, COPIED_MS);
    } catch {
      setState("failed");
      setAnnouncement("Copy failed");
    }
  };

  const icon = state === "copied" ? Check : state === "failed" ? CircleX : Copy;
  const text = state === "copied" ? copiedLabel : state === "failed" ? "Copy failed" : label;
  const tone = state === "copied" ? "text-status-healthy hover:text-status-healthy" : undefined;
  const live = (
    // <output> is the semantic role="status" element.
    <output aria-live="polite" className="sr-only">
      {announcement}
    </output>
  );

  if (showLabel) {
    const Glyph = icon;
    return (
      <>
        <Button
          variant={variant}
          size={size === "xs" ? "sm" : size}
          leadingIcon={<Glyph aria-hidden="true" />}
          onClick={onClick}
          className={cn(tone, className)}
        >
          {text}
        </Button>
        {live}
      </>
    );
  }

  return (
    <>
      <IconButton
        icon={icon}
        label={text}
        size={size}
        variant={variant}
        onClick={onClick}
        className={cn(tone, className)}
      />
      {live}
    </>
  );
}

export { CopyButton };
