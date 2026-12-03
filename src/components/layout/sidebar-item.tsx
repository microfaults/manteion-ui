import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";

export interface SidebarItemProps {
  to: string;
  label: string;
  icon: LucideIcon;
  active?: boolean;
  /** The rail: the glyph alone, named by aria-label and a tooltip. */
  collapsed?: boolean;
  /** Called after a click, e.g. to close the drawer. */
  onNavigate?: () => void;
}

/** A sidebar nav row: the active page has a 2px bar on its left edge. */
export function SidebarItem({
  to,
  label,
  icon: Icon,
  active = false,
  collapsed = false,
  onNavigate,
}: SidebarItemProps) {
  const link = (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? label : undefined}
      onClick={onNavigate}
      className={cn(
        "relative flex h-8 w-full items-center gap-3 rounded-md px-3 text-body text-sidebar-muted no-underline transition-colors duration-fast ease-standard hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-offset-[-2px] max-nav:min-h-target-touch [@media(pointer:coarse)]:min-h-target-touch",
        active && "bg-sidebar-accent font-medium text-sidebar-foreground",
        collapsed && "mx-auto h-9 w-9 justify-center px-0",
      )}
    >
      {active ? (
        <span
          aria-hidden="true"
          className="absolute inset-y-1.5 left-0 w-0.5 rounded-r-[2px] bg-sidebar-primary"
        />
      ) : null}
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {collapsed ? null : <span className="truncate">{label}</span>}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip content={label} side="right">
      {link}
    </Tooltip>
  );
}
SidebarItem.displayName = "SidebarItem";
