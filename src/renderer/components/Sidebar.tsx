import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutDashboard, ScrollText, ListChecks, Settings, ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "../state/store";
import { useShallow } from "zustand/shallow";
import { cn } from "../lib/cn";
import { invoke } from "../lib/api";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "logs", label: "Live Logs", icon: ScrollText },
  { id: "rules", label: "Rules", icon: ListChecks },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

export function Sidebar() {
  const { activeTab, setActiveTab, config } = useStore(useShallow((s) => ({
    activeTab: s.activeTab,
    setActiveTab: s.setActiveTab,
    config: s.config,
  })));

  const collapsed = config?.ui.sidebarCollapsed ?? false;

  async function toggleCollapse() {
    const next = !collapsed;
    const updated = await invoke("config.set", { ui: { ...config!.ui, sidebarCollapsed: next } });
    useStore.getState().setConfig(updated);
  }

  return (
    <motion.div
      animate={{ width: collapsed ? 64 : 220 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="flex flex-col shrink-0 border-r border-border bg-bg-800 overflow-hidden"
    >
      <nav className="flex flex-col gap-1 p-2 flex-1">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={cn(
                "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
                active
                  ? "bg-accent/15 text-accent"
                  : "text-white/50 hover:bg-white/5 hover:text-white/80"
              )}
            >
              {active && (
                <motion.div
                  layoutId="active-tab"
                  className="absolute inset-0 rounded-lg bg-accent/15"
                  transition={{ type: "spring", stiffness: 400, damping: 35 }}
                />
              )}
              <Icon className="relative h-4 w-4 shrink-0" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.15 }}
                    className="relative overflow-hidden whitespace-nowrap"
                  >
                    {label}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </nav>

      <div className="p-2 border-t border-border">
        <button
          onClick={toggleCollapse}
          className="flex w-full items-center justify-center rounded-lg p-2 text-white/30 hover:bg-white/5 hover:text-white/60 transition-colors"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>
    </motion.div>
  );
}
