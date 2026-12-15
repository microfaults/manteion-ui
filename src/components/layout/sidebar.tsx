import { IconButton } from "@/components/ui/button";
import { ENV_NAME } from "@/lib/environment";
import { cn } from "@/lib/utils";
import { useRouterState } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Database,
  FlaskConical,
  Layers,
  type LucideIcon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  ShieldAlert,
  Workflow,
} from "lucide-react";
import { SidebarItem } from "./sidebar-item";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Observe",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: BarChart3 },
      { to: "/services", label: "Services", icon: Network },
    ],
  },
  {
    title: "Configure",
    items: [
      { to: "/rules", label: "Rules", icon: ShieldAlert },
      { to: "/faults", label: "Faults", icon: Activity },
      { to: "/workflows", label: "Workflows", icon: Workflow },
      { to: "/datasets", label: "Datasets", icon: Database },
    ],
  },
  {
    title: "Run",
    items: [
      { to: "/experiments", label: "Experiments", icon: FlaskConical },
      { to: "/phases", label: "Phases", icon: Layers },
    ],
  },
  {
    title: "Settings",
    items: [{ to: "/settings/environments", label: "Environments", icon: Settings2 }],
  },
];

interface SidebarProps {
  /** The 56px icon rail. */
  collapsed?: boolean;
  /** Shows the collapse button in the foot. */
  onToggle?: () => void;
  /** Called when a nav item is clicked (the drawer closes). */
  onNavigate?: () => void;
  className?: string;
}

export function Sidebar({ collapsed = false, onToggle, onNavigate, className }: SidebarProps) {
  const currentPath = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav
      aria-label="Primary"
      className={cn(
        "flex min-h-0 w-sidebar shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-slow ease-standard",
        collapsed && "w-rail",
        className,
      )}
    >
      <div
        className={cn(
          "flex h-topbar shrink-0 items-center gap-2 border-b border-sidebar-border px-4",
          collapsed && "justify-center px-0",
        )}
      >
        <img src="/favicon.svg" alt="" className="size-5 shrink-0" />
        <div className={cn("grid min-w-0", collapsed && "sr-only")}>
          <span className="text-[0.9375rem] font-semibold leading-5 tracking-[-0.01em]">
            Manteion
          </span>
          <span className="truncate font-mono text-[0.6875rem] leading-4 text-sidebar-muted">
            {ENV_NAME}
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
        {NAV_SECTIONS.map((section) => (
          <div
            key={section.title}
            className={cn(
              "mb-4 grid gap-0.5",
              collapsed && "mb-2 border-b border-sidebar-border pb-2 last:mb-0 last:border-b-0",
            )}
          >
            <div
              className={cn(
                "px-3 pb-1 font-mono text-mono-label uppercase text-sidebar-muted",
                collapsed && "sr-only",
              )}
            >
              {section.title}
            </div>
            <ul className="grid gap-0.5">
              {section.items.map((item) => (
                <li key={item.to}>
                  <SidebarItem
                    to={item.to}
                    label={item.label}
                    icon={item.icon}
                    active={currentPath === item.to || currentPath.startsWith(`${item.to}/`)}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div
        className={cn(
          "flex shrink-0 items-center justify-between gap-2 border-t border-sidebar-border py-2 pl-4 pr-2 text-small text-sidebar-muted",
          collapsed && "justify-center px-0",
        )}
      >
        {collapsed ? null : <span className="truncate">manteion-ui · v0.1</span>}
        {onToggle ? (
          <IconButton
            icon={collapsed ? PanelLeftOpen : PanelLeftClose}
            label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            size="sm"
            shortcut="["
            tooltipSide={collapsed ? "right" : "top"}
            onClick={onToggle}
            className="text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
          />
        ) : null}
      </div>
    </nav>
  );
}
