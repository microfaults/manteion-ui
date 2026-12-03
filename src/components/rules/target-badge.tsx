import type { RuleTarget } from "@/lib/rule-target";
import { cn } from "@/lib/utils";
import { DatabaseZap, type LucideIcon, Network, Server, Zap } from "lucide-react";

export {
  type FaultSpecLookup,
  type RuleTarget,
  deriveTarget,
  ruleSubtitle,
  specLookup,
} from "@/lib/rule-target";

const GLYPHS: Record<RuleTarget, LucideIcon> = {
  inline: Zap,
  network: Network,
  resource: Server,
  cachebox: DatabaseZap,
};

interface TargetBadgeProps {
  target?: RuleTarget;
  /** The main parameter in muted text after a dot, e.g. "rst" or "+50ms". */
  detail?: string;
  className?: string;
  style?: React.CSSProperties;
}

/** A rule's fault target as a neutral mono badge with a glyph and, when
 *  given, its main parameter. Targets are kinds, not states, so they take no
 *  status colour. Reads as plain text: "network · rst". */
export function TargetBadge({ target = "inline", detail, className, style }: TargetBadgeProps) {
  const Glyph = GLYPHS[target];
  return (
    <span
      data-target={target}
      className={cn(
        "inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-sm bg-muted px-1.5 font-mono text-[11px] font-medium text-foreground",
        className,
      )}
      style={style}
    >
      <Glyph aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
      <span>
        {target}
        {detail ? <span className="text-muted-foreground">{` · ${detail}`}</span> : null}
      </span>
    </span>
  );
}
