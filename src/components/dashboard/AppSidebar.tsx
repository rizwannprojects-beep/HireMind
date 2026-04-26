import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { BrainCircuit, ChevronLeft, LogOut, type LucideIcon, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

interface AppSidebarProps {
  items: readonly NavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  userName: string;
  userHeadline: string;
  onSignOut: () => void;
  onQuickAction?: () => void;
}

export function AppSidebar({
  items,
  activeId,
  onSelect,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  userName,
  userHeadline,
  onSignOut,
  onQuickAction,
}: AppSidebarProps) {
  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-background/70 backdrop-blur md:hidden"
          onClick={onCloseMobile}
          aria-hidden
        />
      ) : null}

      <aside
        className={cn(
          "fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-border/60 bg-sidebar transition-[width,transform] duration-300 md:sticky",
          collapsed ? "w-[4.5rem]" : "w-60",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        )}
      >
        {/* Header */}
        <div className="relative flex items-center justify-between gap-2 px-4 h-14 border-b border-border/60">
          <Link
            to="/"
            className={cn(
              "flex items-center gap-2.5 font-heading text-[15px] font-semibold text-foreground",
              collapsed && "justify-center",
            )}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <BrainCircuit className="h-4 w-4 text-primary" />
            </span>
            {!collapsed && <span>HireMind</span>}
          </Link>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="hidden h-8 w-8 rounded-full text-muted-foreground hover:text-foreground md:inline-flex"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full md:hidden"
              onClick={onCloseMobile}
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Workspace */}
        {!collapsed ? (
          <div className="px-4 pt-5 pb-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Workspace</p>
            <h2 className="mt-1.5 truncate text-sm font-semibold text-foreground">{userName}</h2>
            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{userHeadline}</p>
          </div>
        ) : (
          <div className="mx-auto mt-4 flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <span className="text-xs font-semibold">{userName.slice(0, 1).toUpperCase()}</span>
          </div>
        )}

        {/* Nav */}
        <nav className="relative mt-2 flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
          {items.map((item) => {
            const active = item.id === activeId;
            const button = (
              <button
                key={item.id}
                onClick={() => {
                  onSelect(item.id);
                  onCloseMobile();
                }}
                className={cn(
                  "group relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors focus-ring",
                  collapsed && "justify-center px-2",
                  active
                    ? "bg-accent/60 text-foreground"
                    : "text-muted-foreground hover:bg-accent/40 hover:text-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                {active ? (
                  <motion.span
                    layoutId="sidebar-active-indicator"
                    className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                ) : null}
                <item.icon
                  className={cn(
                    "h-[15px] w-[15px] shrink-0 transition-colors",
                    active ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );

            return collapsed ? (
              <Tooltip key={item.id} delayDuration={150}>
                <TooltipTrigger asChild>{button}</TooltipTrigger>
                <TooltipContent side="right" className="font-medium">
                  {item.label}
                </TooltipContent>
              </Tooltip>
            ) : (
              button
            );
          })}
        </nav>

        {/* Footer */}
        <div className="relative space-y-1 border-t border-border/60 px-2 py-3">
          {!collapsed && onQuickAction ? (
            <button
              onClick={onQuickAction}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground focus-ring"
            >
              <Sparkles className="h-[15px] w-[15px] text-primary" />
              Quick profile
            </button>
          ) : null}
          {collapsed ? (
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <button
                  onClick={onSignOut}
                  aria-label="Sign out"
                  className="mx-auto flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground focus-ring"
                >
                  <LogOut className="h-[15px] w-[15px]" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Sign out</TooltipContent>
            </Tooltip>
          ) : (
            <button
              onClick={onSignOut}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground focus-ring"
            >
              <LogOut className="h-[15px] w-[15px]" />
              Sign out
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

/** Bottom nav for mobile — shows top 5 items as quick switcher */
export function MobileBottomNav({
  items,
  activeId,
  onSelect,
}: {
  items: readonly NavItem[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  const visible = items.slice(0, 5);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/85 px-2 py-2 backdrop-blur-xl md:hidden">
      <div className="flex items-stretch justify-around gap-1">
        {visible.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={cn(
                "relative flex flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              {active ? (
                <motion.span
                  layoutId="bottomnav-active"
                  className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-primary"
                />
              ) : null}
              <item.icon className="h-4 w-4" />
              <span className="truncate">{item.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
